const crypto = require("node:crypto");
const { json, methodNotAllowed, parseBody, getUser, handleError, options } = require("./_shared/http.cjs");

const MIME_EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

function hasMatchingSignature(bytes, mime) {
  if (mime === "image/png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/webp") return bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  return false;
}

exports.handler = async (event) => {
  const preflight = options(event);
  if (preflight) return preflight;
  if (event.httpMethod !== "POST") return methodNotAllowed(["POST", "OPTIONS"]);
  try {
    const context = await getUser(event);
    const body = parseBody(event);
    const workspaceId = String(body.workspaceId || "");
    const mime = String(body.mime || "").toLowerCase();
    const base64 = String(body.base64 || "");
    if (!/^[0-9a-f-]{36}$/i.test(workspaceId)) return json(400, { error: "Espacio de trabajo no válido." });
    if (!Object.hasOwn(MIME_EXT, mime)) return json(400, { error: "Solo se aceptan imágenes PNG, JPG o WebP." });
    if (!/^(?:[a-z0-9+/]{4})*(?:[a-z0-9+/]{2}==|[a-z0-9+/]{3}=)?$/i.test(base64)) return json(400, { error: "La imagen codificada no es válida." });
    const bytes = Buffer.from(base64, "base64");
    if (!bytes.length || bytes.length > 4 * 1024 * 1024) return json(413, { error: "Cada imagen debe pesar como máximo 4 MB." });
    if (!hasMatchingSignature(bytes, mime)) return json(415, { error: "El contenido real del archivo no coincide con el formato de imagen declarado." });

    const fileName = crypto.randomUUID() + "." + MIME_EXT[mime];
    const objectPath = workspaceId + "/" + fileName;
    const response = await fetch(context.url + "/storage/v1/object/nexodigital-assets/" + objectPath, {
      method: "POST",
      headers: {
        apikey: context.anonKey,
        authorization: "Bearer " + context.token,
        "content-type": mime,
        "cache-control": "public, max-age=31536000, immutable",
        "x-upsert": "false"
      },
      body: bytes
    });
    if (!response.ok) {
      const details = await response.json().catch(() => ({}));
      const error = new Error(details.message || details.error || "No se pudo almacenar la imagen.");
      error.statusCode = response.status === 403 ? 403 : response.status === 413 ? 413 : 400;
      throw error;
    }
    const publicUrl = context.url + "/storage/v1/object/public/nexodigital-assets/" + objectPath;
    return json(201, { path: objectPath, publicUrl, mime, size: bytes.length });
  } catch (error) {
    return handleError(error);
  }
};
