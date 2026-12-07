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

## Fuera de esta beta
La fase 5 (autenticación, cuentas, sincronización nube, publicación automática, dominios, suscripciones, pagos y analítica) no está implementada.
