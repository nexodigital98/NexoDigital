# NexoDigital

NexoDigital es un sistema de tarjetas digitales profesionales con mini páginas de presentación. Las carpetas de especialidades existentes se conservan como plantillas HTML independientes; el nuevo NexoDigital Studio incorpora un motor común para editar proyectos y exportarlos.

## Studio beta

Abre la carpeta NexoDigitalStudio desde un servidor HTTPS o localhost (no desde file://). Permite:
- Elegir uno de los 40 sectores existentes o comenzar con un perfil general.
- Importar textos, servicios, color y redes desde el data/content.json heredado y abrir el diseño HTML original como referencia.
- Editar identidad, contacto, galería, bloques y su orden.
- Escoger estilos visuales moderno, corporativo o editorial.
- Guardar varios proyectos localmente con IndexedDB y respaldo en localStorage.
- Generar QR de URL, QR vCard, VCF, HTML autónomo offline y formatos imprimibles.

El Studio conserva el modo local-first y ahora incluye una primera integración SaaS en NexoDigitalStudio/cloud.html: cuentas Supabase, espacios multi-cliente con roles, proyectos sincronizados, publicación pública, versiones y analítica básica. Requiere la configuración de Supabase y Netlify descrita en docs/FASE_5_SAAS_SETUP.md. Netlify publica solo dist, que se genera con npm run build; las funciones y migraciones quedan fuera del directorio estático.

## Generador de clientes

NexusBuilder.js crea una carpeta independiente con plantilla, CMS y formulario locales, offline-assets.json, manifiesto y Service Worker por cliente. Se ejecuta con Node.js desde la raíz y solicita el código heredado NEXUS-.

El código NEXUS- sigue siendo Base64 y sirve únicamente como formato de configuración; no es un mecanismo de autenticación, firma digital ni autorización.

## Pruebas y auditoría

Con Node.js 20 o superior:
- npm test ejecuta pruebas del Studio, exportador, importación heredada, generador y compatibilidad del CMS/formulario.
- npm run audit:templates revisa la estructura de las 40 plantillas heredadas.

GitHub Actions ejecuta ambos comandos en cada push a main o ramas feature/** y en Pull Requests hacia main.

## Alcance fuera de esta entrega

La fase 5 está en beta inicial: autenticación, base de datos con RLS, proyectos en nube, publicación, versiones e indicadores básicos están implementados. Dominios permiten verificar la propiedad mediante TXT DNS, aunque la asociación en Netlify sigue manual; cobros todavía no están activos.


## Rediseño del producto (en revisión)

La página principal se orienta al catálogo de las 40 plantillas sectoriales. Cada ficha ofrece:
- **Ver diseño**: abre el HTML original del sector.
- **Abrir editor**: abre el editor sectorial heredado, que prepara un ZIP con los cambios; todavía no sincroniza directamente con Cloud.

El acceso al editor NexoDigital Studio y al Panel Cloud se conserva. Los proyectos Studio con una plantilla sectorial se publican usando el HTML original de esa plantilla, mediante el adaptador `NexoDigitalStudio/legacy-publish.mjs` y el CMS heredado. Los perfiles generales siguen usando el renderizador común.

El rediseño está en una rama de revisión y no forma parte de producción hasta fusionar el Pull Request correspondiente. La vista previa de Vercel puede estar sujeta a Deployment Protection.
