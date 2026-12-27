-- Apply only once the server and the public token-based tracker are deployed.
do $$
declare t text;
begin
 foreach t in array array['ac3d_commandes','ac3d_clients','ac3d_items','ac3d_paiements','ac3d_fournitures','ac3d_devis','ac3d_api_keys'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public, anon, authenticated',t);
   execute format('grant select,insert,update,delete on public.%I to anon',t);
   execute format('drop policy if exists ac3d_all on public.%I',t);
   execute format('create policy server_only on public.%I for all to anon using ((select ac3d_shop_private.can_edit())) with check ((select ac3d_shop_private.can_edit()))',t);
 end loop;
 drop policy if exists anon_insert_devis on public.ac3d_devis;
 drop policy if exists authenticated_all_devis on public.ac3d_devis;
end $$;
