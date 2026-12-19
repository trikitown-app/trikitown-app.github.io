// Escribe web/version.json: la versión, el nivel nativo que necesita y la huella SHA-256 de cada fichero
// que la app de iPhone lleva dentro (los mismos que copia la fase de compilación). La app lo usa para
// actualizarse sola (ios/TrikiTown/Actualizador.swift, SPEC 3.33). Lo llama ./version.sh.
// Uso: node ios/manifiesto.mjs  (desde web/)
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Ficheros sueltos y carpetas que van dentro de la app. */
export const SUELTOS = ['index.html', 'privacidad.html', 'privacy.html', 'manifest.webmanifest'];
export const CARPETAS = ['src', 'fuentes', 'iconos', 'vendor'];

/** Rutas relativas (con /) de todo lo que va dentro de la app, ordenadas. Sin ficheros ocultos. */
export function ficheros(raiz) {
  const fuera = [];
  const recorre = (dir) => {
    for (const n of readdirSync(dir)) {
      if (n.startsWith('.')) continue;
      const r = join(dir, n);
      if (statSync(r).isDirectory()) recorre(r);
      else fuera.push(relative(raiz, r).split('\\').join('/'));
    }
  };
  CARPETAS.forEach((c) => recorre(join(raiz, c)));
  return [...SUELTOS, ...fuera.sort()];
}

/** El nivel nativo de la app: `static let nivelNativo = N` en Actualizador.swift. */
export const nivelNativo = (raiz) => Number(/static let nivelNativo = (\d+)/.exec(readFileSync(join(raiz, 'ios/TrikiTown/Actualizador.swift'), 'utf8'))[1]);

/** La versión de la web: VERSION de Ajustes. */
export const versionWeb = (raiz) => /VERSION = '([0-9.]+)'/.exec(readFileSync(join(raiz, 'src/features/ajustes/ajustes.js'), 'utf8'))[1];

export function manifiesto(raiz) {
  const huellas = Object.fromEntries(ficheros(raiz).map((f) => [f, createHash('sha256').update(readFileSync(join(raiz, f))).digest('hex')]));
  return { version: versionWeb(raiz), nativo: nivelNativo(raiz), ficheros: huellas };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const raiz = process.cwd();
  const m = manifiesto(raiz);
  writeFileSync(join(raiz, 'version.json'), JSON.stringify(m, null, 1) + '\n');
  console.log(`version.json: ${m.version}, ${Object.keys(m.ficheros).length} ficheros, nivel nativo ${m.nativo}.`);
}
