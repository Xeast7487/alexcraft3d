create table ac3d_shop_private.assistant (
 singleton boolean primary key default true check(singleton),
 cipher text, enabled boolean not null default false,
 daily_limit int not null default 50 check (daily_limit between 1 and 500),
 check(not enabled or cipher is not null)
);
insert into ac3d_shop_private.assistant default values;
create table ac3d_shop_private.usage (
 day date not null, source text not null, calls int not null,
 primary key(day,source)
);
alter table ac3d_shop_private.assistant enable row level security;
alter table ac3d_shop_private.usage enable row level security;
revoke all on ac3d_shop_private.assistant,ac3d_shop_private.usage from public,anon,authenticated;
create function public.ac3d_assistant(op text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 cfg ac3d_shop_private.assistant%rowtype;
 today date:=(now() at time zone 'America/Toronto')::date;
 src text:=payload->>'source';
 used int;
begin
 if not ac3d_shop_private.can_edit() then raise insufficient_privilege; end if;
 select * into strict cfg from ac3d_shop_private.assistant for update;
 select coalesce(sum(calls),0) into used from ac3d_shop_private.usage where day=today;
 if op='reserve' then
   if not cfg.enabled then return '{"error":"off"}'; end if;
   if src is null or length(src)<>64 then raise exception 'invalid'; end if;
   delete from ac3d_shop_private.usage where day<today;
   if used>=cfg.daily_limit or exists (select from ac3d_shop_private.usage where day=today and source=src and calls>=10)
     then return '{"error":"limit"}'; end if;
   insert into ac3d_shop_private.usage as u values(today,src,1)
    on conflict(day,source) do update set calls=u.calls+1;
   return jsonb_build_object('cipher',cfg.cipher);
 elsif op='save' then
   update ac3d_shop_private.assistant set
     cipher=case when payload->>'remove'='true' then null else coalesce(payload->>'cipher',cfg.cipher) end,
     enabled=(payload->>'enabled')::boolean,daily_limit=(payload->>'limit')::int
     returning * into cfg;
 elsif op<>'status' then raise exception 'invalid';
 end if;
 return jsonb_build_object('configured',cfg.cipher is not null,'enabled',cfg.enabled,'limit',cfg.daily_limit,'used',used);
end $$;
revoke all on function public.ac3d_assistant(text,jsonb) from public,anon,authenticated;
grant execute on function public.ac3d_assistant(text,jsonb) to anon;
