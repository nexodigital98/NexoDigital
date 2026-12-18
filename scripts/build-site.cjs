"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist");
const excludedTopLevel = new Set([
  ".git", ".github", ".netlify", "node_modules", "dist",
  "api", "netlify", "supabase", "tests", "docs", "scripts",
  "package.json", "package-lock.json", "README.md", "netlify.toml",
  "NexusBuilder.js", "Generar_Cliente.bat", "GUIA_PERSONALIZACION.md",
  "fixEncoding.js", "reduceBoxes.js", "temp-script.js", "updateWebsites.js"
]);
const excludedNames = new Set([".DS_Store", "Thumbs.db", "desktop.ini"]);

function shouldCopy(source) {
  const relative = path.relative(root, source);
  if (!relative) return true;
  const parts = relative.split(path.sep);
  if (parts[0].startsWith(".")) return false;
  if (excludedTopLevel.has(parts[0])) return false;
  if (parts.some(part => excludedNames.has(part))) return false;
  if (parts.some(part => part === "node_modules" || part === ".git" || part === "tests")) return false;
  if (parts[0] === "NexoDigitalStudio" && (parts[1] === "scripts" || parts[1] === "README.md" || parts[1] === "package.json")) return false;
  if (parts.at(-1).endsWith(".md")) return false;
  if (parts.at(-1) === "buildCards.js" || parts.at(-1) === "fixEncoding.js") return false;
  return true;
}

function main() {
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });

  let copied = 0;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const source = path.join(root, entry.name);
    if (!shouldCopy(source)) continue;
    const destination = path.join(output, entry.name);
    fs.cpSync(source, destination, {
      recursive: true,
      force: true,
      dereference: true,
      filter: shouldCopy
    });
    copied += 1;
  }

  for (const forbidden of ["api", "netlify", "supabase", "tests", "docs", ".github", "package.json"]) {
    if (fs.existsSync(path.join(output, forbidden))) {
      throw new Error("El directorio público contiene contenido privado/de desarrollo: " + forbidden);
    }
  }
  if (!fs.existsSync(path.join(output, "index.html")) ||
      !fs.existsSync(path.join(output, "NexoDigitalStudio", "cloud.html")) ||
      !fs.existsSync(path.join(output, "NexoDigitalStudio", "public.html"))) {
    throw new Error("Faltan páginas públicas necesarias en dist.");
  }
  process.stdout.write("Build estático generado en dist (" + copied + " entradas superiores).\n");
}

try {
  main();
} catch (error) {
  process.stderr.write("Error generando dist: " + error.message + "\n");
  process.exitCode = 1;
}
