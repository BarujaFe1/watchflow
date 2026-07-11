/**
 * Thin Supabase Auth client via fetch — works without @supabase/* packages.
 * Local-first app stores session in localStorage when magic link succeeds.
 */

const STORAGE_KEY = 'watchflow:supabase-session';

export type SupabaseSession = {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user?: { id: string; email?: string };
};

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase não configurado');
  return { url, key };
}

export function getStoredSession(): SupabaseSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SupabaseSession) : null;
  } catch {
    return null;
  }
}

export function storeSession(session: SupabaseSession | null) {
  if (typeof window === 'undefined') return;
  if (!session) {
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export async function signInWithOtp(email: string, emailRedirectTo: string) {
  const { url, key } = config();
  const response = await fetch(`${url}/auth/v1/otp`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      create_user: true,
      email_redirect_to: emailRedirectTo,
    }),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { msg?: string; error_description?: string }
      | null;
    throw new Error(body?.msg || body?.error_description || 'Falha ao enviar link mágico');
  }
}

export async function signOut() {
  const session = getStoredSession();
  storeSession(null);
  if (!session || !isSupabaseConfigured()) return;
  const { url, key } = config();
  await fetch(`${url}/auth/v1/logout`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${session.access_token}`,
    },
  }).catch(() => undefined);
}

export function createClient() {
  return {
    auth: {
      signInWithOtp: async ({
        email,
        options,
      }: {
        email: string;
        options?: { emailRedirectTo?: string };
      }) => {
        try {
          await signInWithOtp(email, options?.emailRedirectTo ?? '');
          return { error: null };
        } catch (error) {
          return { error: error instanceof Error ? error : new Error('Auth error') };
        }
      },
      getSession: async () => ({ data: { session: getStoredSession() } }),
      getUser: async () => {
        const session = getStoredSession();
        return { data: { user: session?.user ?? null } };
      },
      signOut: async () => {
        await signOut();
        return { error: null };
      },
    },
    from: (table: string) => ({
      upsert: async (row: Record<string, unknown>) => {
        const session = getStoredSession();
        if (!session) return { error: { message: 'Não autenticado' } };
        const { url, key } = config();
        const response = await fetch(`${url}/rest/v1/${table}?on_conflict=user_id`, {
          method: 'POST',
          headers: {
            apikey: key,
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(row),
        });
        if (!response.ok) {
          const text = await response.text();
          return { error: { message: text || 'Falha no upsert' } };
        }
        return { error: null };
      },
      select: (columns: string) => ({
        eq: (column: string, value: string) => ({
          maybeSingle: async () => {
            void columns;
            const session = getStoredSession();
            if (!session) return { data: null, error: { message: 'Não autenticado' } };
            const { url, key } = config();
            const response = await fetch(
              `${url}/rest/v1/${table}?${column}=eq.${encodeURIComponent(value)}&select=payload`,
              {
                headers: {
                  apikey: key,
                  Authorization: `Bearer ${session.access_token}`,
                },
              },
            );
            if (!response.ok) {
              return { data: null, error: { message: await response.text() } };
            }
            const rows = (await response.json()) as Array<{ payload: unknown }>;
            return { data: rows[0] ?? null, error: null };
          },
        }),
      }),
    }),
  };
}
