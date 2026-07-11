'use client';

import { FormEvent, useState } from 'react';
import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isSupabaseConfigured()) {
      setStatus('Supabase não configurado neste ambiente.');
      return;
    }
    setLoading(true);
    setStatus(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      setStatus('Link mágico enviado. Verifique seu e-mail.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Falha ao enviar link.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col justify-center gap-6">
      <Brand />
      <Card>
        <h1 className="font-serif text-3xl text-cream">Entrar</h1>
        <p className="mt-2 text-sm text-muted">
          Magic link via Supabase. Seus dados locais podem ser sincronizados após o login.
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block space-y-2 text-sm text-cream">
            E-mail
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-surface-2 px-3"
              placeholder="voce@email.com"
            />
          </label>
          <Button className="w-full" disabled={loading}>
            {loading ? 'Enviando…' : 'Receber link mágico'}
          </Button>
        </form>
        {status ? <p className="mt-4 text-sm text-muted" role="status">{status}</p> : null}
      </Card>
    </div>
  );
}
