# NexoDigital Studio — Fases 1–4

Studio es un creador local-first para tarjetas digitales y mini páginas de presentación. Incluye biblioteca de sectores, bloques de contenido, previsualización, almacenamiento local, QR, exportación HTML autónoma e impresión.

## Ejecutar y desplegar
Sirve la carpeta NexoDigitalStudio desde HTTPS o localhost. La PWA, los módulos ES y el Service Worker necesitan un origen seguro. Abre index.html mediante un servidor; file:// no es compatible con la PWA.

## Funciones
- Presets para las 40 plantillas existentes y perfil general.\n- Importación de textos, servicios y redes desde el JSON de las plantillas heredadas; acceso al diseño HTML original como referencia.
- Edición de identidad, contacto, marca, fotos y galería.
- Bloques: presentación, servicios, sobre nosotros, galería, catálogo, testimonios, horarios, ubicación, FAQ y contacto.
- Ocultar, duplicar, eliminar y reordenar bloques con arrastre o controles.
- Vista previa de tarjeta y miniweb; selector móvil/escritorio.
- Guardado local de varios proyectos mediante IndexedDB (fallback localStorage).
- Importación y exportación JSON.
- QR web y QR vCard, descarga PNG y archivo VCF.
- HTML autónomo con fotos y QR integrados para consulta offline.
- Impresión de tarjeta 90 × 55 mm y ficha A4.
- PWA básica del editor después de la primera carga en HTTPS.

## Límite offline y QR
El QR web contiene una URL. Una persona que escanea por primera vez sin internet no puede descargar el contenido remoto. El QR vCard contiene texto de contacto y no fotos. El HTML autónomo es el archivo que conserva texto, imágenes y QR. Los enlaces a WhatsApp, correo, redes y mapas requieren internet.

## Almacenamiento
Los borradores permanecen en el navegador y dispositivo donde se crearon. No hay sincronización, cuentas ni base de datos remota. Conserva una copia JSON de cada proyecto.

## Impresión
El Studio ofrece impresión de tarjeta en tamaño 90 × 55 mm y ficha A4. El resultado depende de márgenes, escala, impresora y configuración; realiza una prueba física y valida los QR antes de imprimir tiradas.
