alter table public.ac3d_catalogue add column fulfilment text not null default 'stock'
 check (fulfilment in ('stock','demand','hybrid')),
 add constraint demand_stock check (fulfilment <> 'demand' or stock is not distinct from 0);

create table public.ac3d_livraison (
 singleton boolean primary key default true check(singleton),
 city text not null default '' check(length(city)<=80),
 rates jsonb not null default '[]' check(jsonb_typeof(rates)='array' and jsonb_array_length(rates)<=500),
 revision integer not null default 1
);
alter table public.ac3d_livraison enable row level security;
revoke all on public.ac3d_livraison from public,anon,authenticated;
grant select,update on public.ac3d_livraison to anon;
create policy public_options on public.ac3d_livraison for select to anon using(true);
create policy manage_options on public.ac3d_livraison for update to anon
 using ((select ac3d_shop_private.can_edit())) with check ((select ac3d_shop_private.can_edit()));
insert into public.ac3d_livraison default values;
