import { SITE } from '@/site.config';
import LogoMark from '@/components/LogoMark';
import type { Metadata } from 'next';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import LoginForm from '@/components/admin/LoginForm';

export const metadata: Metadata = { title: 'Administrator sign in', robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const configured = isSupabaseConfigured();
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center gap-2"><LogoMark size={48} /><p className="text-center font-serif text-lg text-ink-soft">{SITE.name.en}</p></div>
        <h1 className="mt-2 text-center font-serif text-3xl font-medium">Editorial dashboard</h1>
        <div className="card mt-8 p-6">
          {configured ? (
            <>
              {sp.error === 'not_authorised' && (
                <p className="mb-4 rounded-md bg-oxblood-soft px-3 py-2 text-sm text-oxblood">This account has no editorial role. Ask an administrator to grant access.</p>
              )}
              <LoginForm next={sp.next ?? '/admin'} />
            </>
          ) : (
            <div className="space-y-3 text-sm text-ink-soft">
              <p className="font-medium text-ink">The database is not connected yet.</p>
              <p>The public site is running on bundled demonstration data. To enable the dashboard, create a Supabase project, run the SQL in <code>supabase/migrations</code> and <code>supabase/seed.sql</code>, and set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.</p>
              <p>Full steps are in the README.</p>
            </div>
          )}
        </div>
        <p className="mt-6 text-center text-xs text-ink-mute"><a href="/" className="hover:text-ink">← Back to {SITE.name.en}</a></p>
      </div>
    </main>
  );
}
