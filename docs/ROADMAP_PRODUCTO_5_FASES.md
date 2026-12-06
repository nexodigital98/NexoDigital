# NexoDigital — plan de cinco fases

## Producto
NexoDigital será un creador especializado de tarjetas digitales con miniweb, QR, versión offline e impresión; no un constructor genérico de sitios.

## Fase 1 — Estabilización y seguridad
- Validar código de cliente, plantilla permitida, nombres, color, teléfonos y enlaces.
- Evitar rutas fuera del proyecto y no borrar carpetas de clientes al regenerar.
- Escapar los datos insertados en HTML; validar URLs y colores antes de aplicarlos.
- Proteger postMessage por origen/fuente y evitar innerHTML con datos de usuarios.
- Optimizar imágenes, rutas relativas y respaldos.

## Fase 2 — Motor compartido
- Esquema JSON versionado para identidad, tema, enlaces y secciones.
- Runtime único y presets por nicho en lugar de copias de lógica.
- Bloques reutilizables: perfil, servicios, galería, catálogo, horarios, ubicación, testimonios, FAQ y CTA.
- Exportación estática independiente con runtime y recursos incluidos.

## Fase 3 — Editor visual
- Añadir, eliminar, duplicar, ocultar y ordenar bloques.
- Vista previa móvil/escritorio en tiempo real.
- Compresión de imágenes, autoguardado, historial y restauración.
- Validación de formularios y previsualización antes de publicar.

## Fase 4 — Offline, QR e impresión
- Service Worker con caché aislada por cliente, versionado y actualización controlada.
- Precargar HTML, CSS, JS, JSON, imágenes y fuentes necesarias.
- QR web (URL) y QR vCard (contacto).
- HTML autónomo para uso offline desde archivos.
- Tarjeta física 90 × 55 mm y ficha A4 con QR; pruebas reales de escaneo e impresión.

## Fase 5 — SaaS y cobros
- Autenticación, roles y aislamiento multi-cliente.
- Base de datos, almacenamiento de imágenes, slugs y dominios personalizados.
- Publicación automática, rollback, respaldo y exportación de datos.
- Planes, límites, pagos, webhooks verificados, renovaciones y suspensión.
- Estadísticas de visitas/clics, soporte, privacidad y auditoría.

## Tiempo estimado (un desarrollador full-stack a tiempo completo)
- MVP asistido vendible (sin autoservicio): 40–60 horas / 1 semana intensa, sujeto a pruebas con clientes.
- V1 robusta (motor común, editor, offline, exportación y QA): 160–240 horas / 4–6 semanas.
- SaaS multiusuario con autenticación, base de datos, dominios y pagos: 320–500 horas acumuladas / 8–12 semanas o más.

## Lanzamiento en siete días
Sí para comenzar a vender el servicio personalizado y asistido; no para prometer una plataforma SaaS terminada. Semana recomendada: (1) seleccionar tres nichos y definir alcance; (2) completar contenido y precios; (3) probar QR/vCard/offline/impresión; (4) revisar móviles, seguridad y rendimiento; (5) publicar tres demos; (6) piloto con usuarios reales; (7) catálogo comercial, proceso de pedido y primeras ventas.

## Límites técnicos que deben comunicarse
Un QR no puede transportar una miniweb con fotos de manera práctica. El QR vCard guarda datos de contacto; el QR web guarda una URL. Una PWA necesita su primera carga con conexión y en HTTPS/localhost para poder almacenarse. El HTML autónomo abre offline, pero WhatsApp, mapas, redes y demás enlaces externos necesitan internet.
