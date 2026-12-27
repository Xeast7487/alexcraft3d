import { NextRequest, NextResponse } from "next/server";
import { integration as supabase } from "@/lib/admin-db";

async function checkApiKey(req: NextRequest): Promise<boolean> {
  const key = req.headers.get("x-api-key");
  if (!key) return false;
  const { data } = await supabase
    .from("ac3d_api_keys")
    .select("id")
    .eq("key", key)
    .eq("active", true)
    .maybeSingle();
  return !!data;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkApiKey(req))) {
    return NextResponse.json({ error: "Clé API invalide ou révoquée." }, { status: 401 });
  }

  const { id } = await params;
  const commandeId = parseInt(id);
  if (isNaN(commandeId)) {
    return NextResponse.json({ error: "ID invalide." }, { status: 400 });
  }

  const { data: commande, error } = await supabase
    .from("ac3d_commandes")
    .select("id, titre, statut, notes, montant_recu, suivi_token, created_at, updated_at")
    .eq("id", commandeId)
    .single();

  if (error || !commande) {
    return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  }

  const { data: items } = await supabase
    .from("ac3d_items")
    .select("id, nom_piece, statut, progression, grammes, prix, notes")
    .eq("commande_id", commandeId)
    .order("id");

  return NextResponse.json({
    id: commande.id,
    titre: commande.titre,
    statut: commande.statut,
    notes: commande.notes,
    montant_recu: commande.montant_recu,
    suivi_token: commande.suivi_token,
    cree_le: commande.created_at,
    mis_a_jour_le: commande.updated_at,
    pieces: (items ?? []).map((item) => ({
      id: item.id,
      nom: item.nom_piece,
      statut: item.statut,
      progression: item.progression,
      grammes: item.grammes,
      prix: item.prix,
      notes: item.notes,
    })),
  });
}
