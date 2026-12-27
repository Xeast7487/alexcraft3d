-- Only return fields already shown by the public tracker. No lookups by numeric ID.
create function public.ac3d_tracking(code text)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',c.id,'titre',c.titre,'statut',c.statut,'notes',c.notes,
  'items',coalesce((select jsonb_agg(jsonb_build_object(
    'nom_piece',i.nom_piece,'statut',i.statut,'en_impression',i.en_impression,
    'progression',i.progression,'temps_restant',i.temps_restant) order by i.id)
    from public.ac3d_items i where i.commande_id=c.id),'[]'::jsonb))
 from public.ac3d_commandes c
 where length(code) between 20 and 120 and code ~ '^[a-zA-Z0-9_-]+$' and c.suivi_token=code
 limit 1
$$;
revoke all on function public.ac3d_tracking(text) from public,anon,authenticated;
grant execute on function public.ac3d_tracking(text) to anon;
