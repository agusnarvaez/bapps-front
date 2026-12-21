// Google Tag Manager con Consent Mode v2 (estándar bapps, bapps-console/docs/estandar/legal.md):
// todo denegado por defecto (index.html) y gtm.js se carga recién cuando el visitante acepta.
// Hasta entonces los eventos quedan en dataLayer y no sale nada a Google.

const PUBLIC_ENV = import.meta.env as Record<string, string | undefined>;

// El ID de GTM es público (va en el HTML de cualquier sitio que lo use). NEXT_PUBLIC_GTM_ID lo pisa
// (vacío lo apaga, como en los tests).
export const GTM_ID = (PUBLIC_ENV.NEXT_PUBLIC_GTM_ID ?? "GTM-KZJBDR9D").trim();

const STORAGE_KEY = "bapps-consent";
export const CONSENT_RESET_EVENT = "bapps:consent-reset";

export type ConsentChoice = "granted" | "denied";

type DataLayerWindow = Window & { dataLayer?: unknown[] };

function dataLayer(): unknown[] {
  const w = window as DataLayerWindow;
  w.dataLayer = w.dataLayer || [];
  return w.dataLayer;
}

// gtag() empuja el objeto arguments: GTM sólo reconoce los comandos de consentimiento con esa forma.
function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  dataLayer().push(arguments);
}

export function getConsent(): ConsentChoice | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function loadGtm() {
  if (!GTM_ID || document.getElementById("gtm-script")) return;
  dataLayer().push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.id = "gtm-script";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  document.head.appendChild(script);
}

export function setConsent(choice: ConsentChoice) {
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Sin localStorage (modo privado estricto): la elección vale sólo para esta visita.
  }
  const value = choice === "granted" ? "granted" : "denied";
  gtag("consent", "update", {
    analytics_storage: value,
    ad_storage: value,
    ad_user_data: value,
    ad_personalization: value,
  });
  if (choice === "granted") loadGtm();
}

/** Al cargar la página: si ya había aceptado, carga GTM. */
export function initAnalytics() {
  if (getConsent() === "granted") setConsent("granted");
}

/** Vuelve a mostrar el banner (link "Cookies" del pie). */
export function resetConsent() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // nada que borrar
  }
  window.dispatchEvent(new Event(CONSENT_RESET_EVENT));
}

export function trackEvent(event: string, params: Record<string, string> = {}) {
  dataLayer().push({ event, ...params });
}

/** Un solo listener para todos los links de contacto, estén donde estén. */
export function trackContactClicks(doc: Document = document) {
  const onClick = (e: MouseEvent) => {
    const link = (e.target as Element | null)?.closest?.("a[href]");
    if (!link) return;
    const href = link.getAttribute("href") ?? "";
    const page = window.location.pathname;
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) {
      trackEvent("contact_whatsapp", { page });
    } else if (href.startsWith("mailto:")) {
      trackEvent("contact_email", { page });
    }
  };
  doc.addEventListener("click", onClick, true);
  return () => doc.removeEventListener("click", onClick, true);
}
