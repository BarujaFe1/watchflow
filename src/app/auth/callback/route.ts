import { NextResponse } from 'next/server';

/** Magic-link callback: redirect into the app. Session is handled client-side. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = url.searchParams.get('next') ?? '/configuracoes';
  return NextResponse.redirect(new URL(next, url.origin));
}
