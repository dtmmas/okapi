import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getPostLoginPath } from '@/lib/session-routing';
import { ArrowRight } from 'lucide-react';
import { AppIcon } from '@/components/AppIcon';
import { applyBrowserBrand } from '@/lib/browser-brand';
import { useSessionStore } from '@/store/useSessionStore';
import { getDemoAccounts, getPublicBrand, type DemoAccountHint } from '@/services/api';

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, loading, error } = useSessionStore();
  const routeNotice = useMemo(() => {
    const state = location.state as { notice?: string } | null;
    return state?.notice?.trim() ?? '';
  }, [location.state]);
  const hideDemoAccounts = useMemo(() => /restauraci[oó]n|respaldo/i.test(routeNotice), [routeNotice]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [brandName, setBrandName] = useState('Restaurante');
  const [logoData, setLogoData] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountHint[]>([]);

  useEffect(() => {
    void getPublicBrand()
      .then((brand) => {
        setBackendOnline(true);
        setBrandName(brand.name);
        setLogoData(brand.logoData ?? null);
      })
      .catch(() => {
        setBackendOnline(false);
      });

    void getDemoAccounts()
      .then((accounts) => setDemoAccounts(accounts))
      .catch(() => setDemoAccounts([]));
  }, []);

  useEffect(() => {
    applyBrowserBrand({ brandName, logoData, pageTitle: 'Acceso' });
  }, [brandName, logoData]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      await login(email.trim().toLowerCase(), password.trim());
      const sessionUser = useSessionStore.getState().user;
      if (sessionUser) {
        navigate(getPostLoginPath(sessionUser), { replace: true });
      }
    } catch {
      return;
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 text-slate-900 dark:bg-[#07070a] dark:text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(251,146,60,0.14),_transparent_22%),radial-gradient(circle_at_bottom_right,_rgba(244,63,94,0.12),_transparent_24%)]" />
      <section className="relative w-full max-w-md rounded-[28px] border border-slate-200/80 bg-white/95 p-6 shadow-[0_20px_80px_rgba(15,23,42,0.1)] backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04] dark:shadow-[0_20px_80px_rgba(0,0,0,0.4)] sm:p-7">
        <div className="flex items-center gap-3">
          {logoData ? (
            <img src={logoData} alt={brandName} className="h-10 w-10 shrink-0 rounded-xl bg-slate-100 object-contain dark:bg-black/30" />
          ) : null}
          <div className="min-w-0">
            <p className="truncate text-xs uppercase tracking-[0.35em] text-amber-600 dark:text-amber-300">{brandName}</p>
            <h1 className="font-display text-2xl text-slate-950 dark:text-white">Iniciar sesión</h1>
          </div>
        </div>

        {backendOnline === false ? (
          <p className="mt-4 rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-100">
            Sin conexión al API. En local: <strong>npm run dev</strong> y <strong>http://localhost:5174</strong>.
          </p>
        ) : null}

        <form className="mt-5 space-y-3" onSubmit={handleSubmit}>
          <label className="block">
            <span className="sr-only">Correo</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-amber-300/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              placeholder="Correo"
            />
          </label>

          <label className="block">
            <span className="sr-only">Contraseña</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-amber-300/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              placeholder="Contraseña"
            />
          </label>

          {routeNotice ? (
            <p className="rounded-xl border border-sky-400/20 bg-sky-500/10 px-3 py-2 text-xs text-sky-900 dark:text-sky-100">{routeNotice}</p>
          ) : null}
          {error ? <p className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p> : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 text-sm font-semibold text-zinc-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Ingresando...' : 'Entrar'}
            <AppIcon icon={ArrowRight} className="h-4 w-4" />
          </button>
        </form>

        {demoAccounts.length && !hideDemoAccounts ? (
          <div className="mt-4 border-t border-slate-200/80 pt-4 dark:border-white/10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-zinc-500">Desarrollo</p>
            <div className="mt-2 flex max-h-40 flex-col gap-1 overflow-y-auto">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(account.password);
                  }}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-left text-xs transition hover:bg-slate-100 dark:border-white/10 dark:bg-black/20 dark:hover:bg-white/[0.06]"
                >
                  <span className="truncate font-medium text-slate-900 dark:text-white">{account.role}</span>
                  <span className="shrink-0 text-[10px] text-slate-500 dark:text-zinc-400">{account.email}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}