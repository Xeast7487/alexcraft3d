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

export async function POST(req: NextRequest) {
  if (!(await checkApiKey(req))) {
    return NextResponse.json({ error: "Clé API invalide ou révoquée." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const email = body?.email?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Le champ 'email' est requis." }, { status: 400 });
  }

  const { data: client, error } = await supabase
    .from("ac3d_clients")
    .select("id, nom, email, telephone, created_at")
    .ilike("email", email)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!client) return NextResponse.json({ error: "Aucun client trouvé avec cet email." }, { status: 404 });

  const { data: commandes } = await supabase
    .from("ac3d_commandes")
    .select("id, titre, statut, created_at, updated_at, suivi_token")
    .eq("client_id", client.id)
    .order("created_at", { ascending: false });

  return NextResponse.json({
    client: {
      id: client.id,
      nom: client.nom,
      email: client.email,
      telephone: client.telephone,
      membre_depuis: client.created_at,
    },
    commandes: (commandes ?? []).map((c) => ({
      id: c.id,
      titre: c.titre,
      statut: c.statut,
      suivi_token: c.suivi_token,
      cree_le: c.created_at,
      mis_a_jour_le: c.updated_at,
    })),
  });
}
