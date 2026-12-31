# Guion de redes de una nota

`social-out/<slug>/guion.json` define las placas, el video y los textos de una nota. Sin guion, `pnpm social`
arma placas básicas con los H2 y no hace video.

## Pasos

1. Buscar los clips: `pnpm social:clips "small shop owner"` (en inglés, 2 o 3 palabras).
   Mirar la imagen de muestra de cada candidato antes de elegir.
2. Escribir `social-out/<slug>/guion.json`.
3. `pnpm social <slug>`: genera placas, PDF, textos y la muestra del short. Tarda unos 2 minutos.
   La nota puede seguir en borrador si el guion trae `titulo`.
4. Mirar las placas y `muestra.jpg`: un cuadro por frase del short, con tiempos aproximados. Corregir y repetir es gratis.
5. Con todo bien, `pnpm social <slug> --voz`: narra y arma el video (unos 330 créditos de ElevenLabs, una vez).
   La voz queda guardada: después se cambia lo visual sin costo. Cambiar una palabra narrada vuelve a cobrar, y hay
   un tope de 2 narraciones por nota.
6. `pnpm social:admin <slug>`: sube video, placas y textos al borrador de la nota. No publica nada.

Todo sale al publicar la nota en https://admin.bapps.com.ar: primero la nota y, cuando ya está online, el video en
Instagram, Facebook y TikTok (`redes.yml`). Las placas salen al otro día a las 12. Buffer trabaja por detrás.

En `.env.local`: `PIXABAY_API_KEY`, `ELEVENLABS_API_KEY`, `SANITY_KEY_BAPPS_UPLOAD` y `BUFFER_API_KEY`.

## Formato

```json
{
  "titulo": "Título de la nota",
  "placas": [
    { "kind": "cover", "kicker": "Rentabilidad", "title": "Facturaste más que nunca.", "punch": "Y no te quedó un peso." },
    { "kind": "cuenta", "title": "Lo que entra no es lo que ganás", "rows": [["Vendiste", "$10.000.000"], ["Te quedó", "$300.000"]], "body": "Es un ejemplo." },
    { "kind": "section", "heading": "5 costos que casi nadie suma", "items": [{ "title": "Tu propio sueldo", "text": "Si no te lo asignás, al negocio lo bancás vos." }] },
    { "kind": "section", "heading": "Enterate el martes, no en diciembre", "body": "Un párrafo corto." },
    { "kind": "cta", "title": "Querés ver cómo sería en tu negocio?", "body": "La primera consulta es gratis. La nota completa está en el link del perfil.", "contact": "WhatsApp 11 6103-7090" }
  ],
  "short": { "frases": ["ver abajo"] },
  "textos": { "instagram": "…", "facebook": "… {link}", "linkedin": "… {link}", "tiktok": "…" }
}
```

## Short

Narrado con la voz de Agustín, sobre filmaciones reales y con la app en un celular. Cuenta una cadena: un problema, la
solución que se le agrega, el problema nuevo que aparece, otra solución. El que mira tiene que entender que bapps arma eso.

```json
{ "frases": [
  { "texto": "Te pasa que estás cortando y no para de sonar el celu?", "decir": "¿Te pasa que estás cortando y no para de sonar el celu?",
    "clip": 378918, "desde": 8.2, "foco": 0.62, "luz": 1.28,
    "avisos": [{ "nombre": "Nico", "texto": "Hola! Tenés turno hoy?", "marca": "mensaje" }] },
  { "texto": "Entonces te armo tu propia página: entran, eligen horario, y listo.", "clip": 378920, "pantallas": [
    { "tipo": "elegir", "negocio": "Barbería Boedo", "detalle": "Abierto hasta las 20", "item": "Corte clásico", "itemDetalle": "45 minutos", "precio": "$ 12.000", "titulo": "Elegí tu horario", "opciones": ["17:15", "18:30", "19:15"], "boton": "Reservar" },
    { "en": "horario", "tipo": "elegir", "negocio": "Barbería Boedo", "detalle": "Abierto hasta las 20", "item": "Corte clásico", "itemDetalle": "45 minutos", "precio": "$ 12.000", "titulo": "Elegí tu horario", "opciones": ["17:15", "18:30", "19:15"], "elegida": "18:30", "boton": "Reservar 18:30" },
    { "en": "listo", "tipo": "listo", "titulo": "Turno reservado", "detalle": "Te espero el jueves a las 18:30.", "filas": [["Día", "Jueves 8"], ["Hora", "18:30"]] }] },
  { "texto": "Eso es una agenda online.", "nombre": "Agenda online" }
] }
```

- `texto` se narra y se subtitula. `decir` (opcional, mismas palabras) cambia sólo la entonación: ahí sí van "¿" y "...".
- `clip`: id de Pixabay. `desde`: segundo en que arranca. `foco`: centro del recorte, de 0 (izquierda) a 1. `luz`: 1.28 aclara
  un clip oscuro. Sin `clip`, la frase sigue con lo que ya se veía, también la pantalla y los avisos.
- `avisos`: tarjetas sobre la filmación. `marca`: `mensaje`, `bien`, `mal` o nada. `inicial` cambia la letra del cuadrito.
- `pantallas`: la app en el celular. `en` es la palabra que la hace aparecer. Tipos:
  - `elegir`: `negocio`, `detalle`, `item`, `itemDetalle`, `precio`, `titulo`, `opciones`, `elegida`, `boton`
  - `listo`: `titulo`, `detalle`, `filas` de `[nombre, valor]`, `boton`
  - `mensaje`: `hora`, `fecha`, `negocio`, `texto`, `botones`, `respuesta`. Sin `texto`, el celular todavía no lo recibió
  - `pago`: `titulo`, `detalle`, `concepto`, `monto`, `nota`, `medios`, `boton`
  - `panel` (lo que ve el dueño): `negocio`, `titulo`, `numeros` de `[nombre, valor]`, `subtitulo`, `lista` de `[nombre, detalle, estado, true si está bien]`, `boton`
- `nombre`: cartel con el nombre de la solución. Va en la frase "Eso es un…".
- El cierre ("Yo armo estos sistemas, en bapps. Escribime y diseñamos el tuyo juntos.") se agrega solo: no escribirlo.

Reglas del short:

- Antes de escribir, cargar las skills `copywriting`, `marketing-psychology` y `social-content`. Con el guion escrito, pasarlo
  por `humanizador` y corregirlo.
- Entre 12 y 16 frases cortas, 800 letras como mucho.
- Primera frase: una escena del oficio que el dueño reconozca ("Te pasa que estás cortando y no para de sonar el celu?").
- Entender, no acusar: nunca decirle que pierde plata, clientes o tiempo, ni cuánto. No conozco su negocio y lo hace quedar mal.
  Los problemas se cuentan como cosas que pasan ("la gente se cuelga"), no como errores suyos.
- Dos a cuatro soluciones encadenadas, cada una con un detalle concreto del día a día. "Eso es un…" le pone nombre a
  la solución, pero no en todas: a lo sumo tres veces.
- Antes del cierre: "No hace falta todo junto. Arrancamos por lo principal y lo vamos armando". Después, directo al cierre.
- Que no suene a IA. Afuera: frases espejo ("Vos cortás. El sistema atiende."), remates de eslogan, tríos, "no es X, es Y",
  dos puntos para dar suspenso y la misma estructura repetida. Prueba: si un amigo no lo diría en un audio de WhatsApp, se cambia.
- Concreto y de a dos: "te armo" para lo que hago yo, "diseñamos juntos" o "arrancamos" para lo que hago con el cliente.
  Ese es el único plural: nunca un "nosotros" de empresa. Tampoco "lo vemos", "capaz" ni "podríamos".
- Sin prometer resultados ni inventar números.
- Hablado, como se lo contarías a un conocido: "se cuelga", "el celu no para". Nada formal, sin tecnicismos ni diálogos actuados.
- Se escribe para el oído: números en palabras fáciles, sin siglas ni símbolos.
- Clips: que se vea el oficio haciéndose. Personas y ropa que puedan ser de Argentina; si no, planos de manos.
  En `muestra.jpg`, que ninguna tarjeta tape una cara.
- Negocios, clientes y montos de las pantallas son inventados: nombres genéricos, nunca los de un cliente real ni puntajes o reseñas.

## Reglas

- Placas: entre 5 y 8. La primera tiene que frenar el scroll sola. `cuenta` y `dato` sólo con números de la nota.
- Clips: personas trabajando en un negocio, cuentas, papeles. Sin marcas ni logos visibles, sin billetes si hay alternativa,
  y sin nada que haga parecer que quien aparece recomienda bapps.
- Textos: `{link}` se reemplaza por el link con UTM de cada red. Sólo en Facebook y LinkedIn: en Instagram y TikTok no se
  puede tocar, va "link del perfil". El de TikTok también se usa en los reels de Instagram y Facebook: corto y hasta 5 hashtags.
- Español rioplatense, sin signos de apertura, en primera persona del singular (nunca "hicimos" ni "nuestro equipo").
- Los números de ejemplo se aclaran como ejemplo. No inventar datos, clientes ni resultados.
