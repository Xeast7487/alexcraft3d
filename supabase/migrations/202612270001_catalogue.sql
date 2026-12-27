-- Catalogue uniquement. Aucune relation avec les clients, les devis ou les commandes.
create schema ac3d_shop_private;
revoke all on schema ac3d_shop_private from public, anon, authenticated;
create table ac3d_shop_private.credentials (
 singleton boolean primary key default true check (singleton),
 digest text not null check (length(digest)=64)
);
alter table ac3d_shop_private.credentials enable row level security;
revoke all on ac3d_shop_private.credentials from public, anon, authenticated;

-- A shop-only credential, never the Supabase service key.
create function ac3d_shop_private.can_edit() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists (select 1 from ac3d_shop_private.credentials
 where digest = encode(sha256(convert_to(nullif(current_setting('request.headers',true),'')::jsonb->>'x-shop-key','UTF8')),'hex'))
$$;
revoke all on function ac3d_shop_private.can_edit() from public, anon, authenticated;
grant usage on schema ac3d_shop_private to anon;
grant execute on function ac3d_shop_private.can_edit() to anon;

create table public.ac3d_catalogue (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name)) between 1 and 80),
 category text not null check (length(trim(category)) between 1 and 50),
 description text not null check (length(trim(description)) between 1 and 1200),
 cents integer not null check (cents between 1 and 10000000),
 colors text[] not null check(cardinality(colors) between 1 and 16),
 stock integer check(stock between 0 and 99999),
 photo text check (length(photo) <= 750000 and photo ~ '^data:image/webp;base64,[A-Za-z0-9+/]+=*$'),
 published boolean not null default false,
 position integer not null default 100,
 revision integer not null default 1,
 check (not published or (photo is not null and stock is not null))
);
alter table public.ac3d_catalogue enable row level security;
revoke all on public.ac3d_catalogue from public, anon, authenticated;
grant select, insert, update on public.ac3d_catalogue to anon;
create policy visible on public.ac3d_catalogue for select to anon using (published);
create policy editorial on public.ac3d_catalogue for all to anon
 using ((select ac3d_shop_private.can_edit())) with check ((select ac3d_shop_private.can_edit()));
