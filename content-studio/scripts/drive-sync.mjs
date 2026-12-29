#!/usr/bin/env node
/**
 * Perez Tours & Transfers — Sincronización con Google Drive (Content Studio)
 *
 * Comandos:
 *   pull [--list] [--dry-run] [--force] [--max <N>]
 *     Lista o descarga archivos nuevos desde 00_NUEVOS_POR_USAR (RAW_FOLDER_ID)
 *     hacia content-studio/inbox-drive/ respetando caché local.
 *
 *   push <archivo> [--dry-run] [--folder <FOLDER_ID>] [--prefix <str>]
 *     Sube un archivo final de content-studio/exports/ a 01_SALIDA_Y_CATALOGO
 *     (OUTPUT_FOLDER_ID), configura permiso público anyoneWithLink (reader)
 *     e imprime el enlace listo para revisión en Kortex.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_STUDIO_DIR = path.resolve(__dirname, '..');
const BRAND_RULES_PATH = path.join(CONTENT_STUDIO_DIR, 'brand', 'brand-rules.json');
const INBOX_DIR = path.join(CONTENT_STUDIO_DIR, 'inbox-drive');
const EXPORTS_DIR = path.join(CONTENT_STUDIO_DIR, 'exports');

export const RAW_FOLDER_ID = '1mxw3j634tkfr_UOyT-e-bLVs7AbN5TeM';
export const OUTPUT_FOLDER_ID = '1RheHSAp8Q0aJvfbs-v_b0jW6rxhbdI5k';
export const DRIVE_CRUDOS_FOLDER_ID = RAW_FOLDER_ID;
export const DRIVE_LISTO_PARA_MUSE_FOLDER_ID = OUTPUT_FOLDER_ID;

const DEFAULT_OUTPUT_FOLDER_NAME = '01_SALIDA_Y_CATALOGO';
const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';

function loadDriveConfig() {
  try {
    const raw = fs.readFileSync(BRAND_RULES_PATH, 'utf8');
    const rules = JSON.parse(raw);
    return {
      rawFolderId:
        process.env.RAW_FOLDER_ID || rules?.drive?.rawFolderId || RAW_FOLDER_ID,
      outputFolderId:
        process.env.OUTPUT_FOLDER_ID || rules?.drive?.outputFolderId || OUTPUT_FOLDER_ID,
      outputFolderName:
        rules?.drive?.outputFolderName || DEFAULT_OUTPUT_FOLDER_NAME,
    };
  } catch {
    return {
      rawFolderId: process.env.RAW_FOLDER_ID || RAW_FOLDER_ID,
      outputFolderId: process.env.OUTPUT_FOLDER_ID || OUTPUT_FOLDER_ID,
      outputFolderName: DEFAULT_OUTPUT_FOLDER_NAME,
    };
  }
}

function quoteCmdArg(arg) {
  const str = String(arg);
  if (process.platform !== 'win32') return str;
  if (/^[a-zA-Z0-9_./:=+-]+$/.test(str)) return str;
  return `"${str.replace(/"/g, '\\"')}"`;
}

function sleepMs(ms) {
  const sab = new SharedArrayBuffer(4);
  const view = new Int32Array(sab);
  Atomics.wait(view, 0, 0, ms);
}

function getGdriveBinaryCandidates() {
  if (process.env.GDRIVE_BIN) {
    return [process.env.GDRIVE_BIN, process.platform === 'win32' ? 'gdrive.exe' : 'gdrive'];
  }
  return process.platform === 'win32' ? ['gdrive', 'gdrive.exe'] : ['gdrive', 'gdrive.exe'];
}

function isAuthFailureMessage(text) {
  return /not authenticated|not logged in|no credentials|unauthorized|invalid_grant|token expired|login required|auth login/i.test(
    String(text || '')
  );
}

function runGdriveWithBinary(bin, args, { maxRetries = 5 } = {}) {
  const isWin = process.platform === 'win32';

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const res = isWin
      ? spawnSync([bin, ...args.map(quoteCmdArg)].join(' '), {
          encoding: 'utf8',
          shell: true,
          windowsHide: true,
        })
      : spawnSync(bin, args, {
          encoding: 'utf8',
          windowsHide: true,
        });

    if (res.error) {
      if (res.error.code === 'ENOENT') {
        const err = new Error(
          `No se encontró el CLI '${bin}' en el PATH.`
        );
        err.code = 'ENOENT';
        throw err;
      }
      throw res.error;
    }

    const stdout = (res.stdout || '').trim();
    const stderr = (res.stderr || '').trim();
    const combined = `${stdout}\n${stderr}`;
    const isTransient =
      combined.includes('RATE_LIMIT_EXCEEDED') ||
      combined.includes('rateLimitExceeded') ||
      combined.includes('unexpected EOF') ||
      combined.includes('connection reset') ||
      combined.includes('TLS handshake timeout');

    if (isTransient && attempt < maxRetries) {
      const waitMs = 1500 * 2 ** attempt;
      console.warn(
        `[${bin}] Error transitorio de red/cuota. Reintentando en ${waitMs} ms...`
      );
      sleepMs(waitMs);
      continue;
    }

    if (res.status !== 0) {
      const detail = stderr || stdout || `Código de salida ${res.status}`;
      const err = new Error(`Error al ejecutar ${bin} ${args.join(' ')}: ${detail}`);
      err.isAuthError = isAuthFailureMessage(combined);
      throw err;
    }

    return { stdout, stderr, binaryUsed: bin };
  }

  throw new Error(`Se agotaron los reintentos al ejecutar ${bin}.`);
}

let preferredGdriveBinary = null;

export function runGdrive(args, { maxRetries = 5 } = {}) {
  const baseCandidates = getGdriveBinaryCandidates();
  const candidates = preferredGdriveBinary
    ? [preferredGdriveBinary, ...baseCandidates.filter((c) => c !== preferredGdriveBinary)]
    : [...new Set(baseCandidates)];

  let lastError = null;
  for (const bin of candidates) {
    try {
      const result = runGdriveWithBinary(bin, args, { maxRetries });
      preferredGdriveBinary = bin;
      return result;
    } catch (err) {
      lastError = err;
      if (err.code === 'ENOENT' || err.isAuthError) {
        continue;
      }
      throw err;
    }
  }

  throw (
    lastError ||
    new Error(
      "No se encontró un CLI 'gdrive' o 'gdrive.exe' autenticado en el PATH."
    )
  );
}

function parseJsonOutput(text, context) {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error(`La respuesta JSON de gdrive (${context}) está vacía.`);
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    const arrayStart = trimmed.indexOf('[');
    const objectStart = trimmed.indexOf('{');
    const candidates = [arrayStart, objectStart].filter((idx) => idx >= 0);
    if (candidates.length > 0) {
      const start = Math.min(...candidates);
      return JSON.parse(trimmed.slice(start));
    }
    throw new Error(`No se pudo parsear JSON de gdrive (${context}): ${trimmed}`);
  }
}

function sanitizeFilename(name) {
  const base = path.basename(name).replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim();
  if (!base || base === '.' || base === '..') {
    throw new Error(`Nombre de archivo inválido recibido desde Drive: "${name}"`);
  }
  return base;
}

function formatBytes(bytesValue) {
  const bytes = Number(bytesValue);
  if (!Number.isFinite(bytes) || bytes < 0) return 'desconocido';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isFileAlreadySynced(localPath, remoteSize) {
  if (!fs.existsSync(localPath)) return false;
  const stat = fs.statSync(localPath);
  if (!stat.isFile()) return false;
  const expected = Number(remoteSize);
  if (Number.isFinite(expected) && expected > 0) {
    return stat.size === expected;
  }
  return stat.size > 0;
}

function parseFlags(args) {
  const flags = {
    list: false,
    dryRun: false,
    force: false,
    help: false,
    max: null,
    folder: null,
    ids: null,
    prefix: '',
  };
  const positional = [];

  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === '--list' || token === '-l') {
      flags.list = true;
    } else if (token === '--dry-run') {
      flags.dryRun = true;
    } else if (token === '--force' || token === '-f') {
      flags.force = true;
    } else if (token === '--help' || token === '-h') {
      flags.help = true;
    } else if (token === '--folder' && args[i + 1]) {
      flags.folder = args[i + 1];
      i += 1;
    } else if (token === '--ids' && args[i + 1]) {
      flags.ids = new Set(
        args[i + 1]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
      i += 1;
    } else if (token === '--prefix' && args[i + 1]) {
      flags.prefix = args[i + 1];
      i += 1;
    } else if (token === '--max') {
      const next = args[i + 1];
      if (!next || Number.isNaN(Number(next))) {
        throw new Error('El parámetro --max requiere un número entero.');
      }
      flags.max = Number(next);
      i += 1;
    } else if (token.startsWith('--max=')) {
      const val = Number(token.slice('--max='.length));
      if (Number.isNaN(val)) {
        throw new Error('El parámetro --max requiere un número entero.');
      }
      flags.max = val;
    } else if (token.startsWith('-')) {
      throw new Error(`Bandera desconocida: ${token}`);
    } else {
      positional.push(token);
    }
  }

  return { flags, positional };
}

function handlePull(args, config) {
  const { flags } = parseFlags(args);
  fs.mkdirSync(INBOX_DIR, { recursive: true });
  const targetFolderId = flags.folder || config.rawFolderId;

  const lsArgs = [
    'readonly',
    'ls',
    targetFolderId,
    '--max',
    String(flags.max !== null ? flags.max : 0),
    '--json',
  ];

  const { stdout } = runGdrive(lsArgs);
  const items = parseJsonOutput(stdout, 'readonly ls');
  if (!Array.isArray(items)) {
    throw new Error('Se esperaba un arreglo JSON al listar la carpeta de Drive.');
  }

  let files = items.filter(
    (item) =>
      item.mimeType !== FOLDER_MIME_TYPE &&
      !String(item.mimeType || '').startsWith('application/vnd.google-apps.')
  );

  if (flags.ids && flags.ids.size > 0) {
    files = files.filter((item) => flags.ids.has(item.id));
  }

  const skippedFolders = items.filter((item) => item.mimeType === FOLDER_MIME_TYPE);

  console.log(
    `Carpeta Drive origen (00_NUEVOS_POR_USAR): ${targetFolderId} (${files.length} archivos seleccionados, ${skippedFolders.length} subcarpetas)`
  );

  let downloaded = 0;
  let alreadyLocal = 0;
  let pending = 0;

  for (const item of files) {
    const safeName = sanitizeFilename(item.name);
    const destPath = path.join(INBOX_DIR, safeName);
    const existsSame = isFileAlreadySynced(destPath, item.size);

    if (existsSame && !flags.force) {
      alreadyLocal += 1;
      if (flags.list || flags.dryRun) {
        console.log(`  [LOCAL]     ${safeName} (${formatBytes(item.size)})`);
      }
      continue;
    }

    if (flags.list || flags.dryRun) {
      pending += 1;
      console.log(`  [NUEVO]     ${safeName} (${formatBytes(item.size)}) [id:${item.id}]`);
      continue;
    }

    console.log(`Descargando: ${safeName} (${formatBytes(item.size)})...`);
    runGdrive(['readonly', 'download', item.id, '--out', destPath]);
    downloaded += 1;
    sleepMs(300);
  }

  if (flags.list || flags.dryRun) {
    console.log(
      `\nResumen (solo lectura): ${pending} nuevos disponibles, ${alreadyLocal} ya en inbox-drive/.`
    );
  } else {
    console.log(
      `\nSincronización completada: ${downloaded} descargados, ${alreadyLocal} omitidos (ya en caché inbox-drive/).`
    );
  }
}

function resolveExportFile(inputPath) {
  const candidates = [
    path.resolve(process.cwd(), inputPath),
    path.resolve(EXPORTS_DIR, inputPath),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  throw new Error(
    `No se encontró el archivo "${inputPath}". Verifica la ruta o colócalo dentro de ${EXPORTS_DIR}`
  );
}

function extractIdFromResponse(stdout, context, { excludeName = '' } = {}) {
  const trimmed = stdout.trim();
  if (!trimmed) {
    throw new Error(`gdrive no devolvió salida (${context}).`);
  }
  try {
    const parsed = parseJsonOutput(trimmed, context);
    if (parsed?.id) return parsed.id;
    if (parsed?.file?.id) return parsed.file.id;
    if (Array.isArray(parsed) && parsed[0]?.id) return parsed[0].id;
  } catch {
    // Fallback por si gdrive devuelve texto plano con el ID.
  }

  const labeledMatch = trimmed.match(/(?:\bID\b|\bid\b)\s*[:=]\s*([A-Za-z0-9_-]{20,})/);
  if (labeledMatch) return labeledMatch[1];

  const baseNoExt = excludeName
    ? path.basename(excludeName, path.extname(excludeName))
    : '';
  const allMatches = [...trimmed.matchAll(/\b([A-Za-z0-9_-]{25,})\b/g)]
    .map((m) => m[1])
    .filter((token) => token !== excludeName && token !== baseNoExt);

  if (allMatches.length > 0) {
    return allMatches[allMatches.length - 1];
  }
  throw new Error(`No se pudo obtener el ID de Drive (${context}): ${trimmed}`);
}

function findFileInFolder(parentFolderId, fileName) {
  const { stdout } = runGdrive([
    'readonly',
    'search',
    '--parent-id',
    parentFolderId,
    '--name-exact',
    fileName,
    '--json',
  ]);
  const matches = parseJsonOutput(stdout, 'readonly search file');
  if (Array.isArray(matches) && matches.length > 0) {
    return matches.find((m) => m.mimeType !== FOLDER_MIME_TYPE) || null;
  }
  return null;
}

export function findExportSubfolder(parentFolderId, subfolderName) {
  const { stdout } = runGdrive([
    'readonly',
    'search',
    '--parent-id',
    parentFolderId,
    '--name-exact',
    subfolderName,
    '--type',
    'folder',
    '--json',
  ]);
  const matches = parseJsonOutput(stdout, 'readonly search');
  if (Array.isArray(matches) && matches.length > 0) {
    return matches[0];
  }
  return null;
}

export function ensureSubfolder(
  parentFolderId,
  subfolderName,
  { dryRun = false } = {}
) {
  // Si parentFolderId ya es directamente la carpeta buscada (p. ej. RAW_FOLDER_ID = 00_NUEVOS_POR_USAR), usarla sin anidar.
  try {
    const info = getDriveFileInfo(parentFolderId);
    if (info && info.name === subfolderName) {
      return { id: parentFolderId, created: false, name: subfolderName, direct: true };
    }
  } catch {
    // Continuar con búsqueda estándar de subcarpeta
  }

  const existing = findExportSubfolder(parentFolderId, subfolderName);
  if (existing?.id) {
    return { id: existing.id, created: false, name: subfolderName };
  }
  if (dryRun) {
    return { id: null, created: false, wouldCreate: true, name: subfolderName };
  }
  const mkdirRes = runGdrive([
    'mutate',
    'mkdir',
    subfolderName,
    '--parent',
    parentFolderId,
    '--json',
  ]);
  const newId = extractIdFromResponse(mkdirRes.stdout, 'mutate mkdir');
  return { id: newId, created: true, name: subfolderName };
}

export function listFolderMedia(folderId, { max = 0 } = {}) {
  const { stdout } = runGdrive([
    'readonly',
    'ls',
    folderId,
    '--max',
    String(max),
    '--json',
  ]);
  const items = parseJsonOutput(stdout, 'readonly ls');
  if (!Array.isArray(items)) {
    throw new Error('Se esperaba un arreglo JSON al listar la carpeta de Drive.');
  }
  return items.filter(
    (item) =>
      item.mimeType !== FOLDER_MIME_TYPE &&
      !String(item.mimeType || '').startsWith('application/vnd.google-apps.')
  );
}

export function getDriveFileInfo(fileId) {
  const { stdout } = runGdrive(['readonly', 'info', fileId, '--json']);
  return parseJsonOutput(stdout, 'readonly info');
}

export function downloadFileById(
  fileId,
  destPath,
  { expectedSize = null, force = false } = {}
) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (!force && isFileAlreadySynced(destPath, expectedSize)) {
    return { destPath, downloaded: false, skipped: true };
  }
  runGdrive(['readonly', 'download', fileId, '--out', destPath]);
  return { destPath, downloaded: true, skipped: false };
}

export function pushFileToDrive(
  localFilePath,
  {
    folderId = OUTPUT_FOLDER_ID,
    remoteFileName = null,
    dryRun = false,
  } = {}
) {
  if (!fs.existsSync(localFilePath) || !fs.statSync(localFilePath).isFile()) {
    throw new Error(`No se encontró el archivo local para subir: ${localFilePath}`);
  }
  const localFileName = path.basename(localFilePath);
  const targetName = remoteFileName || localFileName;

  if (dryRun) {
    return {
      fileId: null,
      remoteFileName: targetName,
      directDownloadUrl: `DRY_RUN_DIRECT://${targetName}`,
      viewUrl: `DRY_RUN_VIEW://${targetName}`,
      dryRun: true,
    };
  }

  const existingRemoteFile = findFileInFolder(folderId, targetName);
  let uploadedFileId;

  if (existingRemoteFile?.id) {
    runGdrive(['mutate', 'update', existingRemoteFile.id, localFilePath, '--json']);
    uploadedFileId = existingRemoteFile.id;
  } else {
    const uploadRes = runGdrive([
      'mutate',
      'upload',
      localFilePath,
      '--parent',
      folderId,
      '--json',
    ]);
    try {
      uploadedFileId = extractIdFromResponse(uploadRes.stdout, 'mutate upload', {
        excludeName: localFileName,
      });
    } catch {
      const found = findFileInFolder(folderId, localFileName);
      if (!found?.id) {
        throw new Error(`No se pudo localizar el ID tras subir "${localFileName}".`);
      }
      uploadedFileId = found.id;
    }
    if (targetName !== localFileName) {
      runGdrive(['mutate', 'rename', uploadedFileId, targetName, '--json']);
    }
  }

  runGdrive([
    'mutate',
    'share',
    uploadedFileId,
    '--type',
    'anyone',
    '--role',
    'reader',
    '--notify=false',
    '--json',
  ]);

  return {
    fileId: uploadedFileId,
    remoteFileName: targetName,
    updated: Boolean(existingRemoteFile?.id),
    directDownloadUrl: `https://drive.google.com/uc?export=download&id=${uploadedFileId}`,
    viewUrl: `https://drive.google.com/file/d/${uploadedFileId}/view?usp=sharing`,
  };
}

function handlePush(args, config) {
  const { flags, positional } = parseFlags(args);
  const targetArg = positional[0];
  if (!targetArg) {
    throw new Error(
      'Debes indicar el archivo a subir. Uso: node content-studio/scripts/drive-sync.mjs push <archivo>'
    );
  }

  const localFilePath = resolveExportFile(targetArg);
  const localFileName = path.basename(localFilePath);
  const remoteFileName = flags.prefix
    ? `${flags.prefix}${localFileName}`
    : localFileName;
  const targetFolderId = flags.folder || config.outputFolderId;

  if (flags.dryRun) {
    console.log(`[dry-run] Archivo local: ${localFilePath}`);
    console.log(`[dry-run] Carpeta destino (${config.outputFolderName}): ${targetFolderId}`);
    console.log(
      `[dry-run] Se subiría "${remoteFileName}" con permiso anyoneWithLink (reader).`
    );
    return;
  }

  const res = pushFileToDrive(localFilePath, {
    folderId: targetFolderId,
    remoteFileName,
    dryRun: false,
  });

  console.log('\nSubida completada en 01_SALIDA_Y_CATALOGO:');
  console.log(`- Archivo: ${res.remoteFileName}`);
  console.log(`- File ID: ${res.fileId}`);
  console.log(`- Enlace directo (Kortex): ${res.directDownloadUrl}`);
  console.log(`- Enlace de vista (Drive): ${res.viewUrl}`);
}

function printHelp() {
  console.log(`Perez Tours & Transfers — drive-sync.mjs

Uso:
  node content-studio/scripts/drive-sync.mjs pull [--list] [--dry-run] [--force] [--max <N>]
  node content-studio/scripts/drive-sync.mjs push <archivo> [--dry-run] [--folder <ID>]`);
}

function main() {
  const [, , command, ...rest] = process.argv;
  if (!command || command === '--help' || command === '-h') {
    printHelp();
    process.exit(0);
  }

  const config = loadDriveConfig();

  if (command === 'pull') {
    if (rest.includes('--help') || rest.includes('-h')) {
      printHelp();
      process.exit(0);
    }
    handlePull(rest, config);
    return;
  }

  if (command === 'push') {
    if (rest.includes('--help') || rest.includes('-h')) {
      printHelp();
      process.exit(0);
    }
    handlePush(rest, config);
    return;
  }

  console.error(`Comando desconocido: "${command}". Usa --help para ver las opciones.`);
  process.exit(1);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  try {
    main();
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
