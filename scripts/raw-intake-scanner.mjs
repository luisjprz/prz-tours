#!/usr/bin/env node
/**
 * Perez Tours & Transfers — Escáner de crudos nuevos (00_NUEVOS_POR_USAR)
 *
 * Monitorea Perez Tours Content Studio / 00_NUEVOS_POR_USAR
 * (RAW_FOLDER_ID: 1mxw3j634tkfr_UOyT-e-bLVs7AbN5TeM) en Google Drive,
 * cachea en content-studio/inbox-drive/, indexa metadata real con ffprobe,
 * actualiza content-studio/data/raw-catalog.json y sincroniza CATALOGO_CRUDOS.md
 * hacia 01_SALIDA_Y_CATALOGO (OUTPUT_FOLDER_ID: 1RheHSAp8Q0aJvfbs-v_b0jW6rxhbdI5k).
 *
 * Uso:
 *   node scripts/raw-intake-scanner.mjs
 *   node scripts/raw-intake-scanner.mjs --dry-run
 *   node scripts/raw-intake-scanner.mjs --watch --interval 300
 *   node scripts/raw-intake-scanner.mjs --no-push
 */

import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  OUTPUT_FOLDER_ID,
  RAW_FOLDER_ID,
  downloadFileById,
  ensureSubfolder,
  listFolderMedia,
  pushFileToDrive,
} from '../content-studio/scripts/drive-sync.mjs';
import {
  CATALOG_MD_FILENAME,
  INTAKE_SUBFOLDER_NAME,
  createEmptyCatalog,
  mergeCatalogEntries,
  normalizeRawCatalog,
  parseFfprobeMediaInfo,
  renderCatalogMarkdown,
} from './content-studio-core.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const INBOX_DIR = path.join(ROOT_DIR, 'content-studio', 'inbox-drive');
const DATA_DIR = path.join(ROOT_DIR, 'content-studio', 'data');
export const RAW_CATALOG_JSON_PATH = path.join(DATA_DIR, 'raw-catalog.json');
export const RAW_CATALOG_MD_PATH = path.join(DATA_DIR, CATALOG_MD_FILENAME);

function parseCliArgs(argv) {
  const opts = {
    dryRun: false,
    watch: false,
    noPush: false,
    intervalSec: 300,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--dry-run') opts.dryRun = true;
    else if (token === '--watch') opts.watch = true;
    else if (token === '--once') opts.watch = false;
    else if (token === '--no-push') opts.noPush = true;
    else if (token === '--help' || token === '-h') opts.help = true;
    else if (token === '--interval' && argv[i + 1]) {
      const sec = Number(argv[i + 1]);
      if (!Number.isFinite(sec) || sec < 10) {
        throw new Error('El parámetro --interval requiere un número >= 10 segundos.');
      }
      opts.intervalSec = sec;
      i += 1;
    } else {
      throw new Error(`Opción no reconocida: ${token}`);
    }
  }
  return opts;
}

export function loadRawCatalog(catalogPath = RAW_CATALOG_JSON_PATH) {
  try {
    if (!fs.existsSync(catalogPath)) return createEmptyCatalog();
    const parsed = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    return normalizeRawCatalog(parsed);
  } catch (err) {
    console.warn(`[catalogo] No se pudo leer ${catalogPath}: ${err.message}`);
    return createEmptyCatalog();
  }
}

export function saveRawCatalog(
  rawCatalog,
  catalogPath = RAW_CATALOG_JSON_PATH,
  mdPath = RAW_CATALOG_MD_PATH
) {
  const catalog = normalizeRawCatalog(rawCatalog);
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), 'utf8');

  const markdown = renderCatalogMarkdown(catalog);
  fs.mkdirSync(path.dirname(mdPath), { recursive: true });
  fs.writeFileSync(mdPath, markdown, 'utf8');
  return markdown;
}

export function syncCatalogAndMarkdownToDrive(
  rawCatalog,
  {
    dryRun = false,
    noPush = false,
    catalogPath = RAW_CATALOG_JSON_PATH,
    mdPath = RAW_CATALOG_MD_PATH,
  } = {}
) {
  const catalog = normalizeRawCatalog(rawCatalog);
  const markdown = renderCatalogMarkdown(catalog);
  if (dryRun) {
    console.log(
      `[raw-scanner] [dry-run] No se modificó ${catalogPath} ni se subió ${CATALOG_MD_FILENAME} (${markdown.length} caracteres generados en memoria).`
    );
    return { pushed: false, dryRun: true, markdownLength: markdown.length };
  }

  saveRawCatalog(catalog, catalogPath, mdPath);
  if (noPush) {
    return { pushed: false, localOnly: true, mdPath };
  }

  const res = pushFileToDrive(mdPath, {
    folderId: process.env.OUTPUT_FOLDER_ID || OUTPUT_FOLDER_ID,
    remoteFileName: CATALOG_MD_FILENAME,
    dryRun: false,
  });
  console.log(`[raw-scanner] ${CATALOG_MD_FILENAME} sincronizado en 01_SALIDA_Y_CATALOGO: ${res.viewUrl}`);
  return { pushed: true, ...res, mdPath };
}

function sanitizeLocalName(name) {
  return path.basename(String(name || 'archivo')).replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim();
}

export function probeLocalMediaFile(filePath, mimeType = '') {
  const res = spawnSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', filePath],
    { encoding: 'utf8', windowsHide: true }
  );
  if (res.status !== 0) {
    throw new Error(`ffprobe falló para "${filePath}": ${(res.stderr || '').trim()}`);
  }
  return parseFfprobeMediaInfo(res.stdout, mimeType);
}

export function scanRawIntakeOnce({
  dryRun = false,
  noPush = false,
  parentFolderId = process.env.RAW_FOLDER_ID || RAW_FOLDER_ID,
  subfolderName = INTAKE_SUBFOLDER_NAME,
} = {}) {
  const nowIso = new Date().toISOString();
  const folder = ensureSubfolder(parentFolderId, subfolderName, { dryRun });

  if (folder.wouldCreate) {
    console.log(
      `[raw-scanner] [dry-run] La subcarpeta "${subfolderName}" aún no existe dentro de ${parentFolderId}; se crearía en ejecución real.`
    );
    const catalog = loadRawCatalog();
    const syncRes = syncCatalogAndMarkdownToDrive(catalog, { dryRun: true, noPush });
    return {
      intakeFolderId: null,
      wouldCreateFolder: true,
      discovered: 0,
      addedCount: 0,
      syncRes,
    };
  }

  console.log(`[raw-scanner] Monitoreando "${subfolderName}" (ID: ${folder.id})`);

  const existingCatalog = loadRawCatalog();
  const existingIds = new Set(existingCatalog.entries.map((e) => e.id));
  const items = listFolderMedia(folder.id, { max: 0 });
  const newItems = items.filter((item) => !existingIds.has(item.id));

  console.log(
    `[raw-scanner] Archivos en Drive: ${items.length} | Nuevos sin indexar: ${newItems.length}`
  );

  const newEntries = [];
  for (const item of newItems) {
    const safeName = sanitizeLocalName(item.name);
    const destPath = path.join(INBOX_DIR, safeName);

    if (dryRun) {
      const mime = String(item.mimeType || '').toLowerCase();
      newEntries.push({
        id: item.id,
        name: item.name,
        mimeType: item.mimeType || 'application/octet-stream',
        size: item.size != null ? Number(item.size) : null,
        modifiedTime: item.modifiedTime || nowIso,
        mediaType: mime.startsWith('video/') ? 'video' : mime.startsWith('image/') ? 'foto' : 'archivo',
        durationSec: null,
        width: null,
        height: null,
        resolution: null,
        orientation: 'desconocida',
        fps: null,
        status: 'disponible',
        indexedAt: nowIso,
      });
      console.log(`  [dry-run] Nuevo crudo detectado: ${item.name} (${item.id})`);
      continue;
    }

    console.log(`[raw-scanner] Descargando/cacheando e inspeccionando: ${safeName} (${item.id})...`);
    downloadFileById(item.id, destPath, { expectedSize: item.size });
    const mediaInfo = probeLocalMediaFile(destPath, item.mimeType || '');

    newEntries.push({
      id: item.id,
      name: item.name,
      localFileName: safeName,
      mimeType: item.mimeType || 'application/octet-stream',
      size: item.size != null ? Number(item.size) : null,
      modifiedTime: item.modifiedTime || nowIso,
      ...mediaInfo,
      status: 'disponible',
      indexedAt: nowIso,
    });
  }

  const { catalog: mergedCatalog, addedCount } = mergeCatalogEntries(existingCatalog, newEntries, {
    intakeFolderId: folder.id,
    nowIso,
  });

  const shouldSync = addedCount > 0 || !fs.existsSync(RAW_CATALOG_MD_PATH) || dryRun;
  const syncRes = shouldSync
    ? syncCatalogAndMarkdownToDrive(mergedCatalog, { dryRun, noPush })
    : { pushed: false, skippedUnchanged: true };

  return {
    intakeFolderId: folder.id,
    createdFolder: Boolean(folder.created),
    discovered: items.length,
    addedCount,
    syncRes,
  };
}

function printHelp() {
  console.log(`Perez Tours & Transfers — raw-intake-scanner.mjs

Uso:
  node scripts/raw-intake-scanner.mjs [opciones]

Opciones:
  --dry-run           Solo lee Drive; no modifica raw-catalog.json ni sube CATALOGO_CRUDOS.md
  --once              Ejecuta un escaneo único (por defecto)
  --watch             Escaneo continuo por intervalo
  --interval <seg>    Intervalo en segundos para --watch (por defecto 300)
  --no-push           Actualiza JSON/MD local sin subir a 01_SALIDA_Y_CATALOGO
  --help, -h          Muestra esta ayuda`);
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const runOnce = () => {
    try {
      const res = scanRawIntakeOnce({ dryRun: opts.dryRun, noPush: opts.noPush });
      console.log(
        `[raw-scanner] Resumen: ${res.discovered} encontrados, ${res.addedCount} nuevos indexados.`
      );
    } catch (err) {
      console.error(`[raw-scanner] Error: ${err.message}`);
      if (!opts.watch) process.exitCode = 1;
    }
  };

  runOnce();
  if (opts.watch) {
    console.log(`[raw-scanner] Vigilando cada ${opts.intervalSec}s (Ctrl+C para salir)...`);
    setInterval(runOnce, opts.intervalSec * 1000);
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  main().catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
