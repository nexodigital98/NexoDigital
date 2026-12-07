# NexoDigital — estado de fases 1 a 5

## Objetivo del producto

Un creador especializado de tarjetas digitales profesionales con miniweb, bloques editables, QR, una copia consultable offline e impresión. No pretende sustituir un constructor web genérico.

## Estado de la entrega

Las fases 1–4 están integradas en main mediante el PR #1. La fase 5 avanza en feature/nexodigital-phase5-saas como beta SaaS inicial. CI ejecuta pruebas automatizadas; la aceptación final requiere configuración de Supabase/Netlify y pruebas manuales con cuentas reales.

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

### Fase 5 — SaaS y cobros (beta inicial en esta rama)

Implementado en código:
- Autenticación de correo/contraseña con Supabase Auth y renovación de sesión en el cliente.
- Espacios de trabajo y roles owner/admin/editor/viewer; listado de miembros, cambio/retiro de colaboradores e invitaciones revocables con token aleatorio hasheado y expiración de 7 días.
- Esquema PostgreSQL multi-tenant con RLS por membresía, políticas para proyectos, dominios, versiones, analítica e invitaciones.
- Sincronización de proyectos entre Studio y nube; snapshots automáticos e historial con restauración.
- Publicar/retirar miniweb con ruta pública /p/:slug.
- Eventos de visita/clic para analítica básica, sin guardar IP y con límite por proyecto.
- Registro y verificación de propiedad de dominios mediante TXT DNS; asociación Netlify y TLS siguen manuales. Esquema de suscripciones/planes; el plan Free limita a 3 proyectos por espacio.
- Subida de imágenes PNG/JPG/WebP al bucket de Supabase Storage por workspace (hasta 4 MB por archivo), con URL pública para las páginas publicadas.
- Recuperación/cambio de contraseña desde el panel Cloud y retorno al Studio de proyectos sincronizados.
- Build estático en dist; funciones Netlify, migraciones, pruebas y archivos de configuración quedan fuera de los archivos publicados.
- Exportación JSON de workspace para owner/admin con datos actuales de proyectos, miembros, dominios y plan (sin tokens de invitación ni snapshots completos).

Pendiente de configuración/implementación antes de producción:
- Crear proyecto Supabase, aplicar la migración y configurar las variables públicas de Auth/API en Netlify.
- Verificar registros, confirmación de correo, invitaciones, roles y aislamiento entre dos cuentas reales.
- Eliminación de cuenta y políticas de retención/backups; la exportación del estado actual del workspace ya está disponible, pero aún no incluye el historial completo de versiones.
- Automatización de verificación y asociación de dominios con la API del proveedor de hosting.
- Elegir pasarela apropiada para el negocio, checkout seguro, webhooks firmados, renovaciones, facturación y conciliación; actualmente no se cobran pagos.
- Políticas de privacidad/consentimiento, soporte, alertas y monitoreo de producción.

## Comandos de verificación

npm test

npm run audit:templates

## Decisión de producción

La beta inicial de fase 5 no debe exponerse a clientes hasta configurar Supabase y Netlify, y completar pruebas multiusuario/RLS, autenticación, publicación y privacidad. Los pagos y la conexión automática de dominios no están activados.
