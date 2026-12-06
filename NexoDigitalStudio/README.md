# NexoDigital Studio — Beta

Este es un módulo de demostración para crear una tarjeta y una miniweb, generar códigos QR localmente, descargar un contacto vCard, imprimir una tarjeta física de 90 × 55 mm y una ficha A4, y exportar un HTML autónomo con imágenes y contenido integrados.

## Uso
Sirve la carpeta desde HTTPS o localhost. La PWA del editor necesita HTTPS/localhost para instalarse. El editor guarda un borrador en el almacenamiento local del navegador.

## Qué hace offline
- El archivo `tarjeta-*-offline.html` es autónomo: texto, imágenes, estilos y biblioteca QR quedan dentro del mismo HTML y abre sin conexión.
- El QR vCard contiene texto de contacto, no fotos ni la miniweb completa. Se limita a 1000 bytes.
- El QR web contiene una URL. Un teléfono nuevo necesita conexión para abrirla por primera vez. La PWA del sitio puede trabajar offline después de la primera visita/descarga.

## Limitaciones
Beta sin cuentas, base de datos, sincronización, publicación automática, pagos ni estadísticas. Los enlaces externos requieren internet. Valida el QR y la impresión en distintos teléfonos antes de entregar.
