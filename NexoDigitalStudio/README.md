# NexoDigital Studio — Beta

Módulo beta para crear y previsualizar una tarjeta y miniweb; generar QR localmente; descargar un contacto vCard; exportar un HTML autónomo con texto, imágenes y códigos QR incrustados; e imprimir una tarjeta de 90 × 55 mm y una ficha A4.

## Uso
Sirve esta carpeta desde HTTPS o localhost. La PWA del editor necesita HTTPS/localhost para instalarse. El editor guarda el borrador en el almacenamiento local del navegador.

## Funciones incluidas
- Editor de identidad, actividad, contacto, descripción, servicios, URL pública, imágenes y color.
- Vista previa de tarjeta y miniweb.
- QR de URL pública y QR vCard.
- Descarga PNG de los QR y contacto .vcf.
- Exportación HTML autónoma con imágenes y QR integrados; puede abrirse sin conexión.
- Diseño imprimible con QR para guardar o imprimir en papel.
- Service Worker para volver a abrir el editor después de la primera carga online.

## Cómo funciona el modo offline
- El archivo `tarjeta-*-offline.html` guarda contenido, imágenes y QR dentro de un único archivo. Se puede abrir sin conexión desde el dispositivo.
- El QR de contacto contiene una vCard textual; no incluye fotos ni la miniweb completa. El editor limita su tamaño para mantener el QR escaneable.
- El QR web contiene una URL. Un teléfono que nunca visitó la página necesita internet para abrirla por primera vez.
- Una PWA alojada puede trabajar offline después de la primera visita online y de almacenar sus recursos.

## Limitaciones
No hay cuentas, base de datos remota, sincronización, publicación automática, pagos, dominios personalizados ni estadísticas. El borrador vive en el navegador donde se creó. Los enlaces externos requieren conexión. Validar escaneo e impresión en dispositivos reales antes de entregar.

## Dependencia de terceros
`qrcode.min.js` es QRCode.js de davidshimjs, bajo licencia MIT; se incluye su archivo de licencia.
