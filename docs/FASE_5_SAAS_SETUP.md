# Configuración de NexoDigital Cloud (fase 5)

## Qué se entrega y qué hace falta

El repositorio incluye funciones Netlify, interfaz de Cloud, integración con el Studio y una migración para Supabase. No se incluyen secretos ni se crea automáticamente tu proyecto Supabase. Para activar el SaaS debes tener acceso a tu cuenta de Supabase y a la configuración del sitio Netlify.

## 1. Crear y preparar Supabase

1. Crea un proyecto nuevo en Supabase.
2. Abre SQL Editor y ejecuta en una sola operación el archivo supabase/migrations/202612060001_phase5_saas.sql.
3. En Project Settings → API copia la URL del proyecto y la clave pública anon legacy (JWT). Esta versión envía esa clave como Authorization en los endpoints públicos; no uses una publishable key nueva en su lugar. Nunca uses service_role en el navegador.
4. En Authentication → Providers → Email, habilita el proveedor de correo. Decide si exigir confirmación de correo; es recomendable activarla.
5. En Authentication → URL Configuration, agrega como URL de redirección permitida la URL de tu sitio seguida de /NexoDigitalStudio/cloud.html, y también localhost para pruebas.

La migración crea workspaces, membresías, proyectos, snapshots, eventos, solicitudes de dominio, invitaciones, una tabla de suscripción y el bucket público de assets. Aplica RLS y políticas por espacio de trabajo. No contiene contraseñas ni claves privadas.

## 2. Variables en Netlify

En Site configuration → Environment variables, añade:

| Variable | Valor |
|---|---|
| SUPABASE_URL | URL HTTPS del proyecto Supabase |
| SUPABASE_ANON_KEY | Clave pública anon/publishable |
| PUBLIC_SITE_URL | URL HTTPS canónica del sitio |
| NETLIFY_DOMAIN_TARGET | Host de destino CNAME que te indique Netlify, solo cuando lo tengas |

No configures SUPABASE_SERVICE_ROLE_KEY para esta versión: las funciones validan al usuario con Auth y usan su JWT junto con la clave pública; las políticas RLS toman la decisión de acceso.

Después guarda las variables y despliega de nuevo el sitio. Netlify ejecuta npm run build y publica únicamente dist; las funciones permanecen en netlify/functions, fuera del directorio público.

## 3. Activar y probar el flujo

El panel permite solicitar recuperación de contraseña. El enlace vuelve a cloud.html y permite establecer una nueva contraseña; configura cloud.html como URL de redirección permitida en Supabase.

1. Abre /NexoDigitalStudio/cloud.html y crea una cuenta con un correo al que tengas acceso.
2. Confirma el correo cuando Supabase lo solicite e inicia sesión.
3. Abre el Studio, edita una tarjeta y pulsa Guardar en nube.
4. Regresa al Panel SaaS. Debe aparecer el proyecto en el espacio de trabajo.
5. Pulsa Publicar, define un slug y abre https://TU-SITIO/p/slug.
6. Comprueba que aparecen las visitas y clics en Analítica.
7. Cambia el proyecto, guarda otra vez, abre Versiones y restaura un snapshot de prueba.
8. Crea un segundo usuario y verifica que no puede leer ni modificar los proyectos del primer usuario. Haz esta prueba antes de invitar clientes reales.

Las invitaciones generan un enlace para compartir manualmente; no se envía correo automático. El destinatario debe crear/iniciar sesión con el mismo correo de destino y aceptar el enlace.

## 4. Dominios propios

El panel genera un token de verificación TXT por dominio. El flujo es:

1. Registra el dominio desde el panel Cloud.
2. Crea el registro TXT con el nombre y el valor exactos que muestra el panel. El nombre suele verse así: `_nexo-verify.tudominio.com`; el valor empieza por `nexodigital-verification=`.
3. Espera la propagación DNS y pulsa **Verificar DNS**. El backend consulta el registro TXT y compara el token.
4. Cuando cambia a `verifying`, la propiedad del dominio está comprobada. **No significa que la miniweb ya se sirva desde ese dominio ni que exista un certificado HTTPS.**

Después de verificar la propiedad:
- Añade el dominio al sitio desde Netlify.
- Para un subdominio como `www.tudominio.com`, configura el CNAME que indique Netlify.
- Para el dominio raíz `tudominio.com`, sigue los registros A, ALIAS o ANAME que indique Netlify y tu proveedor DNS; no todos los DNS admiten CNAME en la raíz.
- Espera la validación y el certificado HTTPS en Netlify.

`NETLIFY_DOMAIN_TARGET` es opcional y se muestra como orientación para subdominios cuando está configurado. Esta entrega no llama a la API administrativa de Netlify, no modifica DNS y no marca el dominio como `active` automáticamente.

No anuncies un dominio como activo solo porque el TXT haya sido validado.

## 5. Planes y cobros

El esquema ya contempla Free, Starter, Pro y Agency. En esta versión:
- Free permite un solo espacio de trabajo por propietario y hasta 3 proyectos en ese espacio;
- Starter contempla 10, Pro 50 y Agency 250 como límites iniciales en la función SQL;
- no existe checkout ni webhook de cobro en producción;
- no se debe cambiar manualmente el plan a un estado pagado sin confirmar un pago.

Antes de cobrar, elige y abre una cuenta de proveedor de pagos apto para tu empresa y país, y añade una integración server-side que verifique firmas de webhook, idempotencia, cambios de suscripción y cancelaciones. No pongas claves privadas en JS de navegador ni en Git.

## 6. Alcance y límites conocidos

- Los proyectos se sincronizan como JSON y el endpoint limita el cuerpo del proyecto a 4.5 MB. Las imágenes data URL originales se convierten a URLs de Storage antes de guardar el proyecto en nube.
- El editor sube imágenes PNG/JPG/WebP al bucket público de Storage usando el JWT del usuario y políticas por workspace. Cada archivo admite hasta 4 MB; las URLs almacenadas son públicas para que la miniweb publicada pueda renderizarlas.
- La analítica registra page view y clics en WhatsApp/teléfono/correo/redes/otros CTA. No almacena IP; el límite actual es 120 eventos por minuto por proyecto.
- El panel muestra hasta 5.000 eventos del período seleccionado.
- Las solicitudes de dominios no completan DNS ni certificados.
- No hay checkout, renovaciones, facturación fiscal ni reembolsos.
- La seguridad depende de aplicar la migración sin omitir políticas y de configurar correctamente Auth en Supabase.

## 7. Exportación de datos

En el panel Cloud, el propietario o administrador puede descargar una copia JSON del espacio de trabajo. Incluye los datos actuales de proyectos, lista de miembros, dominios y plan. No incluye hashes/tokens de invitación ni el historial completo de snapshots; conserva las versiones desde el panel mientras el servicio esté activo. Esta descarga es una exportación de portabilidad, no sustituye una política de backups gestionados.

## 8. Comprobaciones antes de pasar a producción

- Dos cuentas separadas y una invitación con cada rol; cambiar/quitar colaboradores y revocar invitaciones.
- Pruebas de RLS: aislamiento de workspaces y permisos de viewer/editor/admin.
- Confirmación de correo, recuperación de contraseña y renovación de sesión.
- Guardado, lectura, publicación, retirada y restauración de versiones.
- Límite Free y eventos de analítica.
- Prueba de cargas grandes, exportación del espacio y recuperación.
- Registro TXT de dominio, asociación Netlify, DNS CNAME y HTTPS en un entorno real.
- Revisión legal de privacidad/cookies y condiciones de servicio.
- Integración de pasarela y webhooks antes de cobrar.
