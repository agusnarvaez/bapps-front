// Consent Mode v2 (estándar bapps): todo denegado antes de cualquier etiqueta de Google.
// Archivo aparte y no inline: la CSP del sitio sólo permite scripts propios.
// gtm.js lo carga src/lib/analytics.ts recién cuando el visitante acepta las cookies.
window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
gtag("consent", "default", {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
  wait_for_update: 500,
});
