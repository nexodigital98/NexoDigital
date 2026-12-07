# NexoDigital Studio — fases 1–4 (beta técnica)

Studio es un editor local-first para tarjetas digitales y mini páginas de presentación. Mantiene las 40 plantillas HTML originales, permite importar parte de su contenido y ofrece un motor compartido con bloques editables.

## Ejecutar
Sirve la carpeta NexoDigitalStudio/ desde HTTPS o localhost. Los módulos ES y el Service Worker requieren un origen seguro; no abras la aplicación desde file://.

## Incluye
- Biblioteca de los 40 sectores actuales más un perfil general.
- Importación de nombre, profesión, descripción, servicios, color, WhatsApp y secciones conocidas desde data/content.json heredado.
- Enlace para abrir el HTML original como referencia. El editor común no recrea exactamente el diseño antiguo: importa datos al renderer nuevo.
- Edición de identidad, contacto, logo, portada y galería.
- Bloques de presentación, servicios, nosotros, galería, catálogo, testimonios, horarios, ubicación, FAQ y contacto.
- Añadir, editar, ocultar, duplicar, eliminar y reordenar bloques.
- Tres estilos visuales: moderno, corporativo y editorial.
- Vista previa de tarjeta y miniweb; controles móvil/escritorio.
- Varios proyectos locales mediante IndexedDB, con respaldo en localStorage.
- Importación y exportación JSON.
- QR web (URL), QR vCard (contacto), PNG y VCF.
- HTML autónomo con textos, imágenes raster locales y códigos QR integrados.
- Impresión de tarjeta 90 × 55 mm y ficha A4.
- PWA del editor para reabrirlo sin conexión tras la primera carga online.

## Modo offline y QR
- El QR web contiene una URL. Un teléfono que la escanea por primera vez necesita internet para descargar la página.
- El QR vCard contiene información de contacto; no contiene fotos ni la miniweb.
- El HTML autónomo contiene los datos, imágenes locales y QR para abrir la presentación sin conexión.
- Las imágenes externas no se incorporan a la copia HTML offline; el editor lo advierte.
- WhatsApp, mapas, correo, redes, calendarios y formularios remotos necesitan internet.
- El Service Worker necesita HTTPS o localhost y una primera visita online.

## Datos y respaldo
Los proyectos se guardan en el navegador/dispositivo donde se crean. No hay cuentas, base de datos remota ni sincronización entre dispositivos. Exporta el proyecto JSON periódicamente para mantener una copia editable.

## Impresión
Hay formatos CSS para tarjeta 90 × 55 mm y ficha A4. El tamaño final depende del navegador, los márgenes, la escala de impresión y el equipo. Antes de entregar, imprime una muestra real y confirma que el QR se escanea desde otro teléfono.

## Pruebas
Desde la raíz del repositorio:
- npm test
- npm run audit:templates

GitHub Actions ejecuta ambas comprobaciones en pushes a main y ramas feature/**, y en Pull Requests hacia main.

## Fuera del alcance de esta beta
La fase 5 sigue separada: autenticación, roles, persistencia multiusuario, publicación automática, dominios personalizados, suscripciones, pagos y analítica aún no están implementados.
