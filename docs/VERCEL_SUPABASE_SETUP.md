# NexoDigital en Vercel + Supabase

Esta configuración conserva las funciones existentes de Netlify y las expone mediante funciones Node.js de Vercel. El frontend actual sigue llamando a `/.netlify/functions/<nombre>`; la regla de reescritura de `vercel.json` envía esas rutas a `/api/<nombre>`.

## Endpoints incluidos

- `auth-config`
- `workspaces`
- `projects` y `project`
- `publish` y `public-site`
- `track-event` y `analytics`
- `versions`
- `members` e `invites`
- `domains` y `verify-domain`
- `upload-asset`
- `export-workspace`

El adaptador traduce el método, cabeceras, cuerpo y parámetros de consulta del objeto Request de Vercel al evento que esperan las funciones actuales. Las funciones originales no se eliminan ni se cambian de plataforma.

## Variables de entorno en Vercel

Configura en Project → Settings → Environment Variables, para Preview y Production según corresponda:

| Variable | Uso |
|---|---|
| `SUPABASE_URL` | URL HTTPS del proyecto Supabase |
| `SUPABASE_ANON_KEY` | Clave pública del proyecto (nunca service_role) |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo backend: para marcar dominios después de validar DNS. Nunca usar en el navegador ni exponer en respuestas. |
| `PUBLIC_SITE_URL` | URL canónica de NexoDigital |
| `VERCEL_DOMAIN_TARGET` | Opcional; úsalo solo si has confirmado el destino CNAME que Vercel indica para tu proyecto. Los dominios raíz pueden requerir un registro A distinto. |

No subas secretos a GitHub ni los incluyas en archivos del navegador. La clave `SUPABASE_SERVICE_ROLE_KEY` debe permanecer exclusivamente en variables de entorno del backend. Las funciones actuales validan el JWT de Supabase y realizan las operaciones con la clave pública y el contexto del usuario; RLS sigue siendo obligatorio.

## Despliegue

1. Añade las variables de entorno en Vercel.
2. Confirma que el proyecto Vercel tenga `Build Command: npm run build` y `Output Directory: dist`.
3. `PUBLIC_SITE_URL` está configurada separadamente para Production (`https://nexusdigital-psi.vercel.app`) y para esta rama Preview. Si cambias de dominio o de rama, actualiza esa variable antes de publicar.
4. Despliega una Preview desde esta rama.
5. Comprueba `/.netlify/functions/auth-config`; debe devolver la configuración pública de Supabase, nunca claves privadas.
6. Prueba registro e inicio de sesión, creación/guardado de proyecto, publicación, lectura pública y analítica con dos cuentas distintas.
7. No fusiones a `main` hasta pasar esas pruebas.

## Modo offline

Esta adaptación no cambia ni elimina el exportador HTML autónomo existente. La publicación online sigue necesitando conexión para la primera visita. La versión descargada debe incluir el HTML, CSS, JavaScript e imágenes requeridos para abrirse después sin conexión. Un QR web no puede entregar contenido completo a un dispositivo que nunca lo descargó y no tiene internet.

## Límites

- El adaptador expone únicamente nombres incluidos en una lista estática; no acepta rutas de archivo arbitrarias.
- El adaptador no convierte las funciones de Netlify a una API nueva; mantiene compatibilidad para reducir cambios.
- Los dominios personalizados requieren añadir primero el dominio al proyecto Vercel, configurar los registros DNS exactos que muestra Vercel y esperar HTTPS. Verificar el TXT solo acredita control del dominio; no asocia automáticamente el dominio al proyecto.
- La integración GitHub de Supabase y el despliegue de migraciones deben configurarse por separado del despliegue de funciones Vercel.
