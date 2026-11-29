import React, { useState } from 'react';
import { Check, Copy, LifeBuoy, Mail, MessageSquarePlus } from 'lucide-react';
import { CREATOR_CONFIG, type SocialLinkItem } from '../data/creatorConfig';

const SocialIcon: React.FC<{ id: SocialLinkItem['id'] }> = ({ id }) => {
  if (id === 'github') {
    return (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
        />
      </svg>
    );
  }
  if (id === 'instagram') {
    return (
      <svg
        className="h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }
  return (
    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
};

interface SiteFooterProps {
  compact?: boolean;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ compact = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CREATOR_CONFIG.supportEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const bugMailHref = `mailto:${CREATOR_CONFIG.supportEmail}?subject=${encodeURIComponent(
    '[diglet.id] Laporan Masalah / Bug'
  )}&body=${encodeURIComponent(
    'Halo,\n\nSaya ingin melaporkan masalah di diglet.id:\n- Perangkat / Browser:\n- Penjelasan masalah:\n'
  )}`;

  const feedbackMailHref = `mailto:${CREATOR_CONFIG.supportEmail}?subject=${encodeURIComponent(
    '[diglet.id] Saran & Masukan Fitur'
  )}&body=${encodeURIComponent(
    'Halo,\n\nSaya punya saran untuk diglet.id:\n'
  )}`;

  return (
    <footer
      className={`${
        compact ? 'mt-10' : 'mt-auto'
      } border-t border-sky-100 bg-white/75 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/75`}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Creator & Support Info */}
        <div className="space-y-2">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            <span className="font-display font-bold text-slate-900 dark:text-slate-100">
              {CREATOR_CONFIG.appName}
            </span>
            <span className="mx-2 text-slate-400" aria-hidden="true">
              ·
            </span>
            <span>Dibuat oleh {CREATOR_CONFIG.creatorName}</span>
            <span className="mx-2 text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Punya kendala atau ide fitur? Hubungi support kami.
            </span>
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={bugMailHref}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <LifeBuoy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Laporkan Masalah</span>
            </a>

            <a
              href={feedbackMailHref}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-sky-100 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-sky-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Kirim Saran</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              title={`Salin email support: ${CREATOR_CONFIG.supportEmail}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-600 transition-colors hover:border-sky-200 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-700 dark:text-emerald-400">Email tersalin</span>
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>{CREATOR_CONFIG.supportEmail}</span>
                  <Copy className="h-3 w-3 text-slate-400" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Creator Social Links */}
        <nav aria-label="Tautan media sosial pembuat" className="flex flex-wrap items-center gap-2">
          {CREATOR_CONFIG.socials.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-200 hover:bg-sky-50/70 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-sky-300 whitespace-nowrap shrink-0"
            >
              <SocialIcon id={item.id} />
              <span>{item.handle ? `${item.label} (${item.handle})` : item.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
};
