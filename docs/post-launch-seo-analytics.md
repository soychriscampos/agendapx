# Comprobaciones posteriores al deploy de HelloPx

Dominio canónico: `https://hellopx.app`. Contenedor GTM: `GTM-KS8WT2LM`.

## Google Search Console

1. Verifica la propiedad de dominio `hellopx.app` en Search Console.
2. En **Sitemaps**, envía `https://hellopx.app/sitemap.xml` y confirma que se procese sin errores. Debe listar `/` y `/encuesta`.
3. Inspecciona `https://hellopx.app/login`. Confirma que Google puede rastrearla y detecta `noindex, nofollow` en el HTML y en `X-Robots-Tag`; solicita su retirada temporal si aún aparece en resultados.
4. Inspecciona `https://hellopx.app/` y confirma canonical, estado indexable, título, descripción y datos estructurados. Después solicita su indexación.
5. Inspecciona `/encuesta` y confirma que continúa accesible e indexable.

## Vista social

6. Comprueba que `https://hellopx.app/opengraph-image` responde como PNG de 1200 × 630 y contiene el isotipo original, la marca y la propuesta aprobada.
7. Valida Open Graph y Twitter Cards con los inspectores de vista previa disponibles antes de compartir una URL; confirma `summary_large_image`.

## Google Tag Manager y GA4

8. En el contenedor `GTM-KS8WT2LM`, configura el destino de GA4 con la propiedad y el flujo web correctos. El código del sitio no define ni inventa un ID de medición.
9. Crea activadores de evento personalizado para `demo_cta_click`, `demo_form_step_completed`, `demo_slot_selected` y `generate_lead`, y sus etiquetas GA4 correspondientes. No agregues variables ni parámetros de campos de formularios, contactos, fechas u horarios.
10. En cada etiqueta de GA4, exige el consentimiento integrado `analytics_storage`. No agregues etiquetas publicitarias ni medición automática de páginas privadas.
11. Usa Preview de GTM y DebugView de GA4: antes de aceptar, confirma que no se descarga `gtm.js` ni se envía medición; al rechazar, confirma lo mismo. Tras aceptar, verifica los cuatro eventos y que `generate_lead` ocurra solo al completarse una solicitud.
12. Marca `generate_lead` como evento clave en GA4. Publica los cambios del contenedor solo después de validar los consentimientos y eventos.

## Rutas privadas y previews

13. En inspección de URLs, comprueba `noindex, nofollow` y `X-Robots-Tag` en `/master`, `/app`, `/login` y las rutas privadas/API relevantes. No bloquees `/login` en robots.txt: Google necesita leer su `noindex`.
14. Confirma que Preview/desarrollo devuelve `Disallow: /`, un sitemap vacío y `noindex` en las respuestas.
