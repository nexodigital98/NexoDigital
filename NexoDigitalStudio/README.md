# NexoDigital Studio — fases 1–4 (beta técnica)

Editor local-first para tarjetas digitales y mini páginas profesionales. Conserva las 40 plantillas HTML originales e importa sus datos comunes a un motor compartido.

## Ejecutar
Sirve NexoDigitalStudio/ desde HTTPS o localhost. Los módulos ES y el Service Worker necesitan un origen seguro; file:// no es compatible con PWA.

## Incluye
- Biblioteca con los 40 sectores actuales más un perfil general.
- Importar nombre, profesión, descripción, servicios, color, WhatsApp y redes desde data/content.json heredado.
- Abrir el HTML original como referencia. El motor nuevo no reproduce automáticamente cada layout antiguo: importa los datos comunes a bloques nuevos.
- Edición de identidad, contacto, logo, portada y galería.
- Enlaces de Facebook, Instagram, TikTok y LinkedIn con validación de URL.
- Bloques de presentación, servicios, nosotros, galería, catálogo, testimonios, horarios, ubicación, FAQ y contacto.
- Añadir, editar, ocultar, duplicar, eliminar y reordenar bloques.
- Tres estilos visuales: moderno, corporativo y editorial.
- Vista previa de tarjeta/miniweb, con selector móvil/escritorio.
- Deshacer/Rehacer (Ctrl+Z / Ctrl+Y) con historial local limitado a 60 estados.
- Varios proyectos locales mediante IndexedDB, con respaldo en localStorage.
- Importación/exportación JSON.
- QR web (URL), QR vCard (contacto), PNG y VCF.
- HTML autónomo con textos, imágenes raster locales y QR integrados.
- Impresión de tarjeta 90 × 55 mm y ficha A4.
- PWA del editor para reabrirlo sin conexión tras la primera carga online.

## Modo offline y QR
- El QR web contiene una URL; la primera apertura remota necesita internet.
- El QR vCard contiene datos de contacto, no fotos ni la miniweb.
- El HTML autónomo conserva datos, imágenes locales y QR para abrir la presentación sin conexión.
- Imágenes externas se omiten del HTML offline y el editor avisa.
- WhatsApp, mapas, correo, redes, calendarios y formularios remotos necesitan internet.
- El Service Worker requiere HTTPS/localhost y una primera visita online.

## Datos y respaldo
Los proyectos se guardan en el navegador/dispositivo donde se editan. No hay cuentas, sincronización cloud ni base de datos remota. Exporta JSON periódicamente para guardar una copia editable.

## Impresión
Los estilos preparan tarjeta 90 × 55 mm y ficha A4. El tamaño final depende del navegador, márgenes, escala e impresora. Imprime una muestra real y verifica el QR desde otro teléfono antes de hacer tiradas.

## Pruebas
Desde la raíz:
- npm test
- npm run audit:templates

GitHub Actions ejecuta ambas comprobaciones en pushes y Pull Requests.

## NexoDigital Cloud — beta inicial de fase 5
- Abre cloud.html para crear cuenta/iniciar sesión, administrar espacios de trabajo y ver proyectos publicados.
- El botón Guardar en nube del editor sincroniza el proyecto actual; al abrir un proyecto desde el panel se carga en el Studio.
- Incluye roles owner/admin/editor/viewer, gestión de miembros, invitaciones revocables, recuperación de contraseña, snapshots, publicación en /p/slug y analítica de visitas/clics.
- Los dominios propios pueden validar su propiedad mediante TXT DNS; la asociación Netlify y el certificado TLS siguen siendo manuales.
- Owner/admin pueden exportar el estado actual del espacio como JSON desde Cloud.
- Requiere configurar el proyecto Supabase y las variables de Netlify; sigue docs/FASE_5_SAAS_SETUP.md.
- Los proyectos se sincronizan en JSON y las imágenes raster locales se suben al bucket público de Supabase Storage por espacio de trabajo. Cada imagen admite hasta 4 MB. Las URLs son públicas para que la miniweb pueda mostrarlas.
- Los dominios propios se registran como solicitudes, pero debes configurar DNS y asociarlos manualmente en Netlify.
- Los cobros no están activos. La base registra planes/suscripciones y aplica límite de 3 proyectos en Free; todavía no hay checkout ni webhook del proveedor.
- No se envían correos de invitación automáticamente: el panel genera un enlace para compartir manualmente.

## Pendiente antes de producción SaaS
Configurar Supabase/Netlify, probar registro y confirmación de correo, permisos con usuarios distintos, publicar/retirar, límites, restaurar versiones, verificar dominios y elegir/integrar la pasarela de pagos.


## Publicación con plantilla sectorial

Cuando un proyecto Cloud tiene un `templateId` que coincide con una de las 40 plantillas heredadas, la ruta pública carga el HTML original de ese sector dentro de un iframe y le envía los datos del proyecto mediante el mensaje seguro `nexus-preview`. El CMS de la plantilla aplica los textos, colores, imágenes, redes y secciones del proyecto. Así se conserva la tarjeta original y su botón Más Información; los perfiles generales continúan usando el renderizador del Studio.

La publicación sectorial mantiene el diseño visual original. La edición desde el editor heredado sigue descargando un ZIP y todavía no escribe directamente en Cloud; la sincronización directa de ese editor es una tarea pendiente.
