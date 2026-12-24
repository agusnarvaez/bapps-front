"use client";

import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  CONSENT_RESET_EVENT,
  GTM_ID,
  getConsent,
  initAnalytics,
  setConsent,
  trackContactClicks,
  type ConsentChoice,
} from "@/lib/analytics";

/** Banner de cookies (estándar bapps): "Rechazar" y "Aceptar" del mismo tamaño. Sin GTM_ID no se muestra. */
export default function CookieBanner() {
  const t = useTranslations("cookies");
  const locale = useLocale();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const stop = trackContactClicks();
    if (!GTM_ID) return stop;
    initAnalytics();
    setOpen(getConsent() === null);
    const reopen = () => setOpen(true);
    window.addEventListener(CONSENT_RESET_EVENT, reopen);
    return () => {
      stop();
      window.removeEventListener(CONSENT_RESET_EVENT, reopen);
    };
  }, []);

  if (!open) return null;

  const choose = (choice: ConsentChoice) => {
    setConsent(choice);
    setOpen(false);
  };

  const button =
    "flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-bapps-purple";

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t("title")}
      className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-md rounded-xl border border-border bg-background-secondary p-4 shadow-lg shadow-black/30 sm:left-6 sm:right-auto sm:mx-0 lg:left-auto lg:right-24"
    >
      <p className="text-sm leading-relaxed text-foreground-muted">
        {t("text")}{" "}
        <a href={`/${locale}/privacidad`} className="underline hover:text-foreground">
          {t("more")}
        </a>
      </p>
      <div className="mt-3 flex gap-3">
        <button
          type="button"
          onClick={() => choose("denied")}
          className={`${button} border border-border text-foreground hover:bg-background-tertiary`}
        >
          {t("reject")}
        </button>
        <button
          type="button"
          onClick={() => choose("granted")}
          className={`${button} border border-bapps-purple bg-bapps-purple text-background hover:bg-bapps-purple-light`}
        >
          {t("accept")}
        </button>
      </div>
    </div>
  );
}
