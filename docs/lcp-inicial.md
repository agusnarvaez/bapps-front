# LCP inicial

El último chequeo de laboratorio informado para producción registró un LCP de 5,24 s; no hay datos CrUX para atribuir ese valor a visitantes reales. Se eliminó la pantalla que tapaba el contenido durante 1,2 s más la transición de salida.

No se pudieron realizar las tres mediciones móviles de Lighthouse en este entorno: no hay Chrome disponible ni acceso a la red para instalarlo o medir producción. Por eso no se conoce la mediana posterior ni se puede identificar con una traza el cuello de botella restante. La espera artificial era un bloqueo identificado en el código, no una medición del desglose completo del LCP.

Para completar el diagnóstico, ejecutar tres auditorías Lighthouse móviles sobre la misma versión y URL, con idéntica configuración de dispositivo, red y caché. Registrar los tres valores y su mediana; si es de 2,5 s o más, revisar en la traza el elemento LCP y el desglose de TTFB, carga del recurso y demora de renderizado, y documentar el cuello de botella observado. Comparar por separado con datos de usuarios reales cuando estén disponibles.
