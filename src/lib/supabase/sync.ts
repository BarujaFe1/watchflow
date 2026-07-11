import type { AppData } from '@/lib/storage';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

/** Push full local snapshot to Supabase when authenticated. */
export async function pushSnapshot(data: AppData): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { ok: false, error: 'Supabase não configurado' };
  try {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return { ok: false, error: 'Não autenticado' };
    const { error } = await supabase.from('app_snapshots').upsert({
      user_id: auth.user.id,
      payload: data,
      updated_at: new Date().toISOString(),
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Falha no sync' };
  }
}

/** Pull remote snapshot if newer than local updatedAt. */
export async function pullSnapshot(): Promise<AppData | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return null;
    const { data, error } = await supabase
      .from('app_snapshots')
      .select('payload')
      .eq('user_id', auth.user.id)
      .maybeSingle();
    if (error || !data?.payload) return null;
    return data.payload as AppData;
  } catch {
    return null;
  }
}
