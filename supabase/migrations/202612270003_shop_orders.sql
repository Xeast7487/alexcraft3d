-- The public PostgREST role cannot read buyers or mutate orders directly.
create table ac3d_shop_private.orders (
 id uuid primary key,
 ref uuid unique not null default gen_random_uuid(),
 created_at timestamptz not null default now(),
 state text not null default 'received' check(state in ('received','confirmed','ready','delivered','cancelled')),
 buyer text not null,
 email text not null,
 destination text not null,
 shipping integer,
 subtotal bigint not null,
 lines jsonb not null,
 fingerprint text not null,
 source_hash text not null
);
alter table ac3d_shop_private.orders enable row level security;
revoke all on ac3d_shop_private.orders from public,anon,authenticated;
create index shop_orders_created on ac3d_shop_private.orders(created_at desc);

create function public.ac3d_shop_orders(op text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 o ac3d_shop_private.orders%rowtype;
 p public.ac3d_catalogue%rowtype;
 cfg public.ac3d_livraison%rowtype;
 k uuid;
 line jsonb;
 units integer;
 taken integer;
 items jsonb:='[]';
 amount bigint:=0;
 fee integer;
 dest text;
 sig text;
 next_state text;
begin
 if ac3d_shop_private.can_edit() is not true then
   raise insufficient_privilege;
 end if;
 if op='list' then
   return (select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.id),'[]')
    from (select id,ref,created_at,state,buyer,email,destination,shipping,subtotal,lines
          from ac3d_shop_private.orders order by created_at desc,id limit 50 offset (payload->>'offset')::integer) q);
 end if;
 k:=(payload->>'id')::uuid;
 if k is null or op is null or op not in ('place','change') then raise exception 'invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(k::text,0));
 select * into o from ac3d_shop_private.orders where id=k for update;
 if op='change' then
   next_state:=payload->>'state';
   if o.id is null then raise exception 'changed'; end if;
   if o.state=next_state then return to_jsonb(o.state); end if;
   if o.state is distinct from payload->>'previous' or not (
      (o.state='received' and next_state in ('confirmed','cancelled')) or
      (o.state='confirmed' and next_state in ('ready','cancelled')) or
      (o.state='ready' and next_state in ('delivered','cancelled'))
   ) then raise exception 'changed'; end if;
   if next_state='cancelled' then
     for line in select value from jsonb_array_elements(o.lines) order by value->>'id' loop
       taken:=(line->>'taken')::integer;
       if taken>0 then
         update public.ac3d_catalogue set stock=stock+taken, revision=revision+1
          where id=(line->>'id')::uuid and stock is not null and fulfilment<>'demand' and stock+taken<=99999;
         if not found then raise exception 'restore'; end if;
       end if;
     end loop;
   end if;
   update ac3d_shop_private.orders set state=next_state where id=k;
   return to_jsonb(next_state);
 end if;

 sig:=encode(sha256(convert_to((payload-'source')::text,'UTF8')),'hex');
 if o.id is not null then
   if o.fingerprint<>sig then raise exception 'duplicate'; end if;
   return jsonb_build_object('ref',o.ref);
 end if;
 if coalesce(jsonb_array_length(payload->'lines'),0) not between 1 and 40 then raise exception 'invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(payload->>'source',1));
 perform pg_advisory_xact_lock(hashtextextended(payload->>'email',2));
 if (select count(*) from ac3d_shop_private.orders where created_at>now()-interval '15 minutes'
     and (source_hash=payload->>'source' or email=payload->>'email'))>=5 then raise exception 'limited'; end if;

 select * into strict cfg from public.ac3d_livraison for share;
 dest:=payload->>'postal';
 if dest='' then
   if cfg.city='' or cfg.city is distinct from payload->>'city' then raise exception 'changed'; end if;
   dest:='Ramassage · '||cfg.city;
   fee:=0;
 else
   if dest is null or dest !~ '^[ABCEGHJKLMNPRSTVXY][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9]$'
     then raise exception 'invalid'; end if;
   select (value->>'cents')::integer into fee from jsonb_array_elements(cfg.rates)
    where value->>'prefix'='*' or starts_with(dest,value->>'prefix')
    order by (value->>'prefix'='*'), length(value->>'prefix') desc limit 1;
   dest:='Expédition · '||dest;
 end if;
 if fee is distinct from (payload->>'fee')::integer then raise exception 'changed'; end if;
 -- Lock product rows in a consistent order, including across colour variants.
 for line in select value from jsonb_array_elements(payload->'lines') order by value->>'id',value->>'c' loop
   units:=(line->>'qty')::integer;
   select * into p from public.ac3d_catalogue where id=(line->>'id')::uuid and published for update;
   if not found or units is null or units not between 1 and 999 or
      (line->>'c'=any(p.colors)) is not true or p.cents is distinct from (line->>'cents')::integer
      or (p.fulfilment='stock' and p.stock<units)
      or p.fulfilment is distinct from line->>'mode' then raise exception 'changed'; end if;
   taken:=least(units,p.stock);
   if taken>0 then
     update public.ac3d_catalogue set stock=stock-taken,revision=revision+1 where id=p.id;
   end if;
   items:=items||jsonb_build_array(jsonb_build_object('id',p.id,'name',p.name,'color',line->>'c',
     'qty',units,'taken',taken,'cents',p.cents));
   amount:=amount+units::bigint*p.cents;
 end loop;
 insert into ac3d_shop_private.orders(id,buyer,email,destination,shipping,subtotal,lines,fingerprint,source_hash)
 values(k,payload->>'buyer',payload->>'email',dest,fee,amount,items,sig,payload->>'source') returning * into o;
 return jsonb_build_object('ref',o.ref);
end $$;
revoke all on function public.ac3d_shop_orders(text,jsonb) from public,anon,authenticated;
grant execute on function public.ac3d_shop_orders(text,jsonb) to anon;
