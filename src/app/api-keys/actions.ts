'use server';

import { getCurrentUser } from "@/lib/auth";
import { supabase } from '@/lib/admin-db';

export async function listerApiKeys() {
  await getCurrentUser();
  const { data } = await supabase
    .from('ac3d_api_keys')
    .select('id, nom, key_preview, active, created_at')
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function genererApiKey(nom: string): Promise<string> {
  await getCurrentUser();
  const key = `2f3d_${crypto.randomUUID().replace(/-/g, '')}`;
  const key_preview = key.slice(0, 12) + '••••••••••••••••••••';

  await supabase.from('ac3d_api_keys').insert({ nom, key, key_preview, active: true });
  return key;
}

export async function revoquerApiKey(id: string) {
  await getCurrentUser();
  await supabase.from('ac3d_api_keys').update({ active: false }).eq('id', id);
}
