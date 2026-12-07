# NexoDigital — estado de fases 1 a 5

## Objetivo del producto

Un creador especializado de tarjetas digitales profesionales con miniweb, bloques editables, QR, una copia consultable offline e impresión. No pretende sustituir un constructor web genérico.

## Estado de esta rama

Las bases de las fases 1–4 están implementadas en feature/nexodigital-product-mvp. No se han fusionado en main. CI ejecuta pruebas automáticas y una auditoría de las 40 plantillas; la aceptación final todavía requiere pruebas manuales en navegador, teléfonos y una impresora real.

### Fase 1 — Estabilización, compatibilidad y seguridad

Implementado:
- Allowlist de 40 plantillas y validación de contenido, color, WhatsApp, Calendly, Base64 y rutas en el generador.
- Generación en directorio temporal y movimiento atómico; no sobrescribe una entrega existente.
- Copia local de nexus-cms.js y formulario.js dentro de cada cliente generado.
- CMS compatible con propiedades heredadas de colores, textos especiales, imágenes, redes y orden/visibilidad de secciones.
- Formulario compatible con radio, select, precarga data-qid, webhook HTTPS, WhatsApp y Calendly.
- Sanitización de textos, validación de URLs, contraste, imágenes raster y protección del mensaje live-preview por origen y ventana padre.
- Pruebas unitarias y de integración para generador, CMS/formulario y datos.

Pendiente de verificación externa:
- Revisión de seguridad independiente y pruebas de penetración.
- Revisar manualmente formularios de las 40 plantillas y todos los webhooks reales.
- Rate-limit, protección anti-spam y recepción segura requieren backend (fase 5).

### Fase 2 — Motor común y plantillas

Implementado:
- Esquema JSON versionado (v2) para identidad, tema, contacto, medios y bloques.
- 40 presets asociados a las carpetas heredadas.
- Adaptador para importar los campos comunes desde data/content.json (nombre, profesión, descripción, servicios, color, redes y secciones).
- Renderizadores compartidos para tarjeta, miniweb y ficha de impresión.
- Biblioteca de bloques: presentación, servicios, nosotros, galería, catálogo, horarios, ubicación, testimonios, FAQ y contacto.
- Las 40 páginas originales se conservan y pueden abrirse como referencia.

Límite explícito:
- El editor común no reconstruye exactamente todos los layouts HTML antiguos como bloques editables. Importa el contenido común y ofrece su propio conjunto de estilos y bloques; el diseño heredado se abre aparte como referencia.

### Fase 3 — Editor visual

Implementado:
- Crear, clonar, eliminar, importar y exportar proyectos.
- Edición de datos, logo, portada, galería y color.
- Añadir, editar, ocultar, duplicar, eliminar y ordenar bloques por arrastre o controles.
- Vista previa en vivo de tarjeta y miniweb con selector móvil/escritorio.
- Tres estilos visuales: moderno, corporativo y editorial.
- Enlaces de Facebook, Instagram, TikTok y LinkedIn con validación, mostrados en tarjeta, miniweb y HTML offline.
- Deshacer/rehacer con Ctrl+Z / Ctrl+Y e historial limitado a 60 estados.
- Autoguardado local con IndexedDB y fallback localStorage.
- Validación previa a exportar y límites de imagen/proyecto.

Pendiente:
- Edición inline directa sobre la previsualización y controles de diseño más avanzados.
- Pruebas de usabilidad y accesibilidad con clientes.
- Pruebas de accesibilidad y usabilidad con clientes.

### Fase 4 — Offline, QR e impresión

Implementado:
- Service Worker del Studio con caché versionada de sus módulos.
- Para sitios generados: manifiesto offline-assets.json, caché aislada por cliente, lista de recursos requeridos y límite de precarga.
- QR web (URL) y QR vCard (contacto), descarga PNG y VCF.
- HTML autónomo con contenido, imágenes raster locales y QR incrustados para consulta sin internet.
- Imprimir tarjeta (90 × 55 mm) y ficha A4.
- Las imágenes remotas se omiten de la copia HTML offline y se avisa al usuario.

Límites que se deben explicar:
- Un QR web transporta una URL; la primera apertura remota necesita internet.
- El QR vCard transporta texto de contacto, no fotos ni toda la miniweb.
- El HTML autónomo es el formato que contiene datos e imágenes para abrir sin conexión.
- WhatsApp, mapas, redes, correo, calendarios y formularios remotos necesitan internet.
- El Service Worker requiere HTTPS/localhost y una primera visita online. La exportación HTML autónoma puede abrirse como archivo local.

Pruebas manuales aún necesarias:
- Escaneo QR en Android/iOS con diferentes apps de cámara.
- Prueba modo avión de la PWA y del HTML exportado.
- Tirada de prueba de tarjeta 90 × 55 mm y ficha A4, confirmando tamaño y legibilidad.
- Comprobar límites de almacenamiento/caché en dispositivos con poco espacio.

### Fase 5 — SaaS y cobros (fuera de esta entrega)

- Autenticación, roles, aislamiento multi-cliente y base de datos.
- Almacenamiento de imágenes, slugs y dominios propios.
- Publicación, versiones, rollback, copias de seguridad y exportación.
- Planes, pagos, webhooks firmados, renovaciones y facturación.
- Analítica, privacidad, soporte, límites de uso y monitoreo.

## Comandos de verificación

npm test

npm run audit:templates

## Decisión de producción

Esta rama es una beta técnica verificable, todavía no una aprobación automática de producción. La publicación comercial asistida es posible después de completar las pruebas manuales de QR, offline e impresión. El SaaS autoservicio sigue reservado para la fase 5.
