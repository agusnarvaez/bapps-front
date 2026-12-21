"use client";

import { useEffect } from "react";
import { updateDocumentMetadata } from "@/lib/seo/metadata";

export default function PrivacyPolicyPage() {
  useEffect(() => {
    updateDocumentMetadata({
      title: "Política de Privacidad | BApps",
      description:
        "Cómo BApps recopila, usa y protege los datos personales de sus usuarios. Cumplimiento de la Ley 25.326 de Argentina.",
    });
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <section className="mx-auto max-w-3xl px-6 py-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Política de Privacidad",
            url: "https://bapps.com.ar/es/privacidad/",
            isPartOf: { "@id": "https://bapps.com.ar/#website" },
            inLanguage: "es",
          }),
        }}
      />

      <h1 className="font-[family-name:var(--font-display)] mb-2 text-4xl tracking-tight">
        Política de Privacidad
      </h1>
      <p className="mb-12 text-sm text-foreground-muted">
        Última actualización: diciembre de 2026
      </p>

      <div className="prose prose-invert max-w-none space-y-10 text-foreground-muted leading-relaxed">
        <div>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            1. Quiénes somos
          </h2>
          <p>
            BApps es una agencia argentina de diseño web y desarrollo de
            aplicaciones a medida, operada desde Argentina. Podés contactarnos
            en{" "}
            <a
              href="mailto:contacto@bapps.com.ar"
              className="text-bapps-purple-light hover:underline"
            >
              contacto@bapps.com.ar
            </a>
            .
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            2. Qué datos recopilamos
          </h2>
          <p>
            En este sitio, el único dato personal que recopilamos es la
            información que vos mismo nos enviás a través del formulario de contacto: nombre,
            dirección de email y el mensaje que escribís. Si aceptás las cookies,
            además medimos cómo se usa el sitio con Google Analytics (ver
            Cookies). Si las rechazás, no se carga ninguna etiqueta de Google.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            3. Para qué los usamos
          </h2>
          <p>
            Usamos esos datos únicamente para responder tu consulta. No los
            cedemos a terceros, no los usamos para publicidad y no los
            compartimos con nadie fuera de BApps.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            4. Servicios de terceros
          </h2>
          <p>
            Para el envío del formulario de contacto usamos una API propia
            construida sobre{" "}
            <strong className="text-foreground">Amazon SES (AWS)</strong>.
            No dependemos de un intermediario externo: los mensajes se
            procesan en nuestra propia infraestructura y llegan directo a
            nuestra bandeja.
          </p>
          <p className="mt-3">
            El contenido del sitio (blog, portfolio) se gestiona con{" "}
            <strong className="text-foreground">Sanity CMS</strong>. Sanity no
            tiene acceso a los datos del formulario de contacto.
          </p>
          <p className="mt-3">
            Sólo si aceptás las cookies, cargamos{" "}
            <strong className="text-foreground">Google Tag Manager</strong> y{" "}
            <strong className="text-foreground">Google Analytics</strong>{" "}
            (Google LLC, Estados Unidos), que reciben datos de navegación: páginas
            vistas, dispositivo, país aproximado y clics en los botones de contacto.
            Google también puede usarlos para medir anuncios de BApps.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            5. Tus derechos
          </h2>
          <p>
            De acuerdo con la{" "}
            <strong className="text-foreground">
              Ley 25.326 de Protección de Datos Personales de Argentina
            </strong>
            , tenés derecho a acceder, rectificar o eliminar cualquier dato
            personal que hayamos guardado. Para ejercer estos derechos, escribinos
            a{" "}
            <a
              href="mailto:contacto@bapps.com.ar"
              className="text-bapps-purple-light hover:underline"
            >
              contacto@bapps.com.ar
            </a>{" "}
            y lo resolvemos en menos de 48 horas.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            6. Cookies
          </h2>
          <p>
            Usamos Google Analytics sólo si lo aceptás en el aviso de cookies.
            Hasta que aceptes no se carga ninguna etiqueta de Google, y si
            rechazás no se carga nunca. Podés cambiar tu elección cuando quieras
            con el link &quot;Cookies&quot; al pie de cada página. Además, el sitio
            guarda en tu navegador qué elegiste y puede usar cookies técnicas
            (por ejemplo, el idioma), que no recopilan información personal.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            7. Cimiento CRM y WhatsApp
          </h2>
          <p>
            Cimiento es el sistema de BApps que usan las inmobiliarias para su
            sitio y para registrar las consultas que reciben. Cuando una
            inmobiliaria conecta su número de WhatsApp Business, BApps recibe,
            a través de la plataforma de WhatsApp Business de Meta, los
            mensajes de ese número: el nombre de perfil y el teléfono de quien
            escribe, el texto de los mensajes y las respuestas de la
            inmobiliaria.
          </p>
          <p className="mt-3">
            BApps trata esos datos por cuenta de cada inmobiliaria, que es la
            responsable de la base de datos, y solo para registrar la consulta,
            asignarla a un agente y avisarle por email. Cada inmobiliaria ve
            únicamente sus propias consultas. No los vendemos, no los cedemos a
            terceros, no los usamos para publicidad ni para entrenar modelos de
            inteligencia artificial. Se guardan en nuestros servidores y se
            borran a los 12 meses de la última consulta.
          </p>
          <p className="mt-3">
            <strong className="text-foreground">Borrado de datos:</strong> para
            que eliminemos tus mensajes y tus datos de contacto, escribí a{" "}
            <a
              href="mailto:contacto@bapps.com.ar"
              className="text-bapps-purple-light hover:underline"
            >
              contacto@bapps.com.ar
            </a>{" "}
            con el número desde el que escribiste, o pedíselo a la
            inmobiliaria. Los borramos en menos de 48 horas. Si una
            inmobiliaria desconecta su número, dejamos de recibir sus mensajes.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            8. Cambios a esta política
          </h2>
          <p>
            Si cambiamos algo relevante, actualizamos la fecha de esta página.
            No te enviaremos notificaciones por email sobre cambios en la
            política de privacidad.
          </p>
        </div>
      </div>
    </section>
  );
}
