// Reúne las licencias del código de otros autores que viaja en la app y las guarda en
// src/lib/licencias.json, que es lo que enseña la pantalla «Licencias». Hay que repetirlo al
// cambiar las dependencias:
//
//   npx expo export -p web --source-maps --output-dir /tmp/web
//   npx expo export -p android --source-maps --output-dir /tmp/android
//   node scripts/licencias.mjs /tmp/web /tmp/android
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const carpetas = process.argv.slice(2);
if (!carpetas.length) throw new Error('Faltan las carpetas exportadas con --source-maps.');

// Las dependencias directas pueden llevar solo código de Android, que no sale en los mapas.
const paquetes = new Set(Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies));
const apuntar = ({ sources = [], sections = [] }) => {
  for (const { map } of sections) apuntar(map);
  for (const ruta of sources) {
    const [, nombre] = /.*node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(ruta) ?? [];
    if (nombre && existsSync(`node_modules/${nombre}/package.json`)) paquetes.add(nombre);
  }
};
const mapas = carpetas.flatMap((c) =>
  readdirSync(c, { recursive: true }).filter((f) => f.endsWith('.map')).map((f) => join(c, f)),
);
if (!mapas.length) throw new Error('No hay mapas en esas carpetas.');
for (const mapa of mapas) apuntar(JSON.parse(readFileSync(mapa, 'utf8')));

/** El texto sin la línea de autoría, para juntar los que son iguales. */
const cuerpo = (texto) =>
  texto.replace(/^.*copyright (\(c\)|©|\d).*$/gim, '').replace(/^#* *(the )?mit license.*$/gim, '').replace(/\s+/g, ' ').trim();
const deMIT = readFileSync('node_modules/react/LICENSE', 'utf8');

const grupos = new Map();
const poner = (texto, licencia, nombre, autoria) => {
  const clave = cuerpo(texto).toLowerCase().replace(/[^a-z]/g, '');
  const grupo = grupos.get(clave) ?? { licencia, texto: texto.replace(/\r/g, '').trim(), paquetes: [] };
  grupo.paquetes.push(autoria ? `${nombre} · ${autoria}` : nombre);
  grupos.set(clave, grupo);
};

for (const nombre of [...paquetes].sort()) {
  const carpeta = `node_modules/${nombre}`;
  const { license, author } = JSON.parse(readFileSync(`${carpeta}/package.json`, 'utf8'));
  const archivo = readdirSync(carpeta).find((f) => /^licen[cs]e/i.test(f));
  if (!archivo && license !== 'MIT') throw new Error(`${nombre} no trae su licencia (${license}).`);
  // Algunos paquetes MIT solo la nombran en package.json.
  const texto = archivo ? readFileSync(join(carpeta, archivo), 'utf8') : deMIT;
  const lineas = archivo ? [...texto.matchAll(/^.*copyright (?:\(c\)|©|\d).*$/gim)].map((m) => m[0].trim()) : [];
  const autor = typeof author === 'string' ? author.replace(/ *[<(].*$/, '') : author?.name;
  poner(texto, license, nombre, lineas.slice(0, 3).join(' · ') || autor);
}

// Las bibliotecas de Android que añade la compilación, que no vienen de npm.
const APACHE = [
  'AndroidX y Material Components · The Android Open Source Project',
  'Kotlin y kotlinx.coroutines · JetBrains s.r.o.',
  'OkHttp y Okio · Square, Inc.',
  'Android Image Cropper · ArthurHub, CanHub, Vanniktech',
  'Apache Commons Codec y Commons IO · The Apache Software Foundation',
];
const textoApache = readFileSync('node_modules/typescript/LICENSE.txt', 'utf8');
for (const nombre of APACHE) poner(textoApache, 'Apache-2.0', nombre);
poner(readFileSync('assets/fuentes/LICENCIA.txt', 'utf8'), 'OFL-1.1', 'Instrument Sans (letra) · The Instrument Sans Project Authors');
for (const nombre of ['Hermes y Yoga', 'Fresco', 'Brotli · Google']) poner(deMIT, 'MIT', nombre);

poner(readFileSync('node_modules/webidl-conversions/LICENSE.md', 'utf8'), 'BSD-2-Clause', 'Glide · Copyright 2014 Google, Inc.');

const lista = [...grupos.values()].sort((a, b) => b.paquetes.length - a.paquetes.length);
// El texto de cada grupo va sin autoría: la de cada paquete está junto a su nombre.
for (const g of lista) if (g.paquetes.length > 1) g.texto = g.texto.replace(/^.*copyright (\(c\)|©|\d).*\n+/gim, '');
writeFileSync('src/lib/licencias.json', `${JSON.stringify(lista, null, 1)}\n`);
console.log(`${paquetes.size} paquetes y ${lista.length} textos.`);
