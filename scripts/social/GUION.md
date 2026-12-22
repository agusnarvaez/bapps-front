# Guion de redes de una nota

`social-out/<slug>/guion.json` define las placas, el video y los textos de una nota. Sin guion, `pnpm social`
arma placas básicas con los H2 y no hace video.

## Pasos

1. Buscar los clips: `pnpm social:clips "small shop owner"` (en inglés, 2 o 3 palabras).
   Mirar la imagen de muestra de cada candidato antes de elegir.
2. Escribir `social-out/<slug>/guion.json`.
3. `pnpm social <slug>`: genera placas, PDF, video y textos. Tarda unos 4 minutos.
   La nota puede seguir en borrador si el guion trae `titulo`.
4. Mirar las placas generadas.
5. `pnpm social:buffer <slug>`: crea los borradores en Buffer. No publica nada.

En `.env.local`: `PIXABAY_API_KEY` y `BUFFER_API_KEY`.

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
  "video": [
    { "seconds": 3.5, "clip": 177164, "kind": "cover", "title": "Facturaste más que nunca.", "punch": "Y no te quedó un peso." },
    { "seconds": 3.5, "clip": 3928, "kind": "dato", "value": "3%", "title": "Tres de cada 100 pesos. Eso ganaste." },
    { "seconds": 4.5, "clip": 86866, "kind": "cta", "title": "Sabés cuánto ganaste este mes?", "body": "La nota completa está en bapps.com.ar/es/blog" }
  ],
  "textos": { "instagram": "…", "facebook": "… {link}", "linkedin": "… {link}", "tiktok": "…" }
}
```

## Reglas

- Placas: entre 5 y 8. La primera tiene que frenar el scroll sola. `cuenta` y `dato` sólo con números de la nota.
- Video: 5 a 7 escenas, 25 a 35 segundos en total, un `clip` distinto por escena. Una idea por escena, pocas palabras.
- Clips: personas trabajando en un negocio, cuentas, papeles. Sin marcas ni logos visibles, sin billetes si hay alternativa,
  y sin nada que haga parecer que quien aparece recomienda bapps.
- Textos: `{link}` se reemplaza por el link con UTM de cada red. Sólo en Facebook y LinkedIn: en Instagram y TikTok no se
  puede tocar, va "link del perfil". El de TikTok también se usa en el reel de Instagram: corto y hasta 5 hashtags.
- Español rioplatense, sin signos de apertura, en primera persona del singular (nunca "hicimos" ni "nuestro equipo").
- Los números de ejemplo se aclaran como ejemplo. No inventar datos, clientes ni resultados.
