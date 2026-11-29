import React, { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { PWAInstallButton } from './PWAInstallButton';
import { SiteFooter } from './SiteFooter';

export const AuthScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'diglet.id — Digital Wallet';
  }, []);

  const mapGoogleAuthError = (code: string): string => {
    switch (code) {
      case 'auth/popup-closed-by-user':
        return 'Jendela login Google ditutup sebelum selesai. Silakan coba lagi.';
      case 'auth/popup-blocked':
        return 'Popup login diblokir oleh browser. Izinkan popup untuk melanjutkan masuk dengan Google.';
      case 'auth/unauthorized-domain':
        return 'Domain aplikasi belum terdaftar di Firebase Console (Authentication → Settings → Authorized domains).';
      default:
        return 'Gagal masuk dengan Google. Silakan coba beberapa saat lagi.';
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      setErrorMsg(mapGoogleAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sky-canvas min-h-screen flex flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-6 py-4">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <img
            src="/icon.svg"
            alt="Logo diglet.id"
            className="h-8 w-8 rounded-lg shadow-xs"
            referrerPolicy="no-referrer"
          />
          <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            diglet.id
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-6 sm:px-6 lg:py-10">
        <div className="grid w-full grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left Editorial Sky Showcase */}
          <div className="flex flex-col justify-between overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
            <div className="relative h-56 w-full overflow-hidden bg-sky-100 dark:bg-slate-800 sm:h-72">
              <img
                src="/src/assets/images/hero_sky_meadow_1795763607386.jpg"
                alt="Pemandangan bukit biru cerah tempat Diglett bersantai"
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-linear-to-t from-slate-900/65 via-slate-900/20 to-transparent" />
              <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <img
                    src="/src/assets/images/diglett_mascot_sky_1795763607049.jpg"
                    alt="Maskot Diglet digital wallet"
                    className="h-16 w-16 rounded-2xl border-2 border-white object-cover shadow-md"
                    referrerPolicy="no-referrer"
                  />
                  <div className="text-white">
                    <p className="text-xs font-medium text-sky-100">Digital Wallet Pribadi</p>
                    <p className="font-display text-lg font-bold">Tenang, Rapi, Terarah</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl text-balance">
                  Catat arus kas harian tanpa ribet, atur langkah menuju Financial Freedom.
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                  Simpan pemasukan dan pengeluaran lengkap dengan catatan detail harianmu, pantau
                  grafik porsi terbesar, pilih metode alokasi dana 70/10/10/10 atau aturan lainnya,
                  unduh spreadsheet & PDF bulanan, serta dapatkan rangkuman santai dari AI.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 border-t border-sky-100 pt-6 dark:border-slate-800 sm:grid-cols-3">
                <div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Grafik Persentase
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Lihat sumber pemasukan & pos pengeluaran terbesarmu secara instan.
                  </p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Financial Freedom
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Pilih skema 70/10/10/10, 50/30/20, Syariah, FIRE, atau atur rasio kustom.
                  </p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Ekspor & Analisa AI
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Unduh catatan Excel bulanan & PDF strategi Financial Freedom dari AI.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Google-Only Auth Card */}
          <div className="flex flex-col justify-center rounded-3xl border border-sky-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8 lg:col-span-5">
            <div className="flex items-center gap-3.5">
              <img
                src="/src/assets/images/diglet_wallet_icon_1795763607084.jpg"
                alt="Ikon dompet diglet.id"
                className="h-14 w-14 rounded-2xl border border-sky-100 object-cover shadow-xs dark:border-slate-700"
                referrerPolicy="no-referrer"
              />
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                  Masuk ke diglet.id
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Satu ketukan dengan akun Google pribadimu
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Belum punya akun? Tidak perlu daftar manual—langsung masuk menggunakan Google dan
              dompet pribadimu akan otomatis dibuat serta tersinkron di laptop maupun HP.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-relaxed text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGoogleLogin()}
              className="mt-6 flex min-h-12.5 w-full items-center justify-center gap-3 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-600 disabled:opacity-60 cursor-pointer"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              </span>
              <span>{loading ? 'Menghubungkan ke Google...' : 'Masuk / Daftar dengan Google'}</span>
            </button>

            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-sky-100 bg-sky-50/50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>
                Seluruh catatan keuangan disimpan secara pribadi di database Firestore milikmu dan
                hanya bisa diakses oleh akun Google yang kamu gunakan.
              </span>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
};
