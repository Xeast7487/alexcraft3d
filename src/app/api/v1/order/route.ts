import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// Endpoint public — authentification par suivi_token (aucune clé API requise)
// POST /api/v1/order  { "id": 42, "token": "uuid..." }
export async function POST(req: NextRequest) {
  let body: { id?: unknown; token?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const commandeId = typeof body.id === "number" ? body.id : parseInt(String(body.id ?? ""));
  const token = typeof body.token === "string" ? body.token.trim() : "";

  if (isNaN(commandeId) || !token) {
    return NextResponse.json({ error: "id et token sont requis." }, { status: 400 });
  }

  const { data: commande, error } = await supabase
    .from("ac3d_commandes")
    .select("id, titre, statut, notes, montant_recu, suivi_token, created_at, updated_at, client_id")
    .eq("id", commandeId)
    .eq("suivi_token", token)
    .single();

  if (error || !commande) {
    return NextResponse.json({ error: "Commande introuvable ou code de suivi invalide." }, { status: 404 });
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
