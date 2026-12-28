#!/usr/bin/env node
/**
 * Perez Tours & Transfers — Worker automatizado de producción de video (Kortex Studio)
 *
 * Escucha exclusivamente el proyecto "Perez Tours & Transfer"
 * (parentProjectId: 99f1b8a1-1fda-4b33-a62a-02e2aac1b0ee) en Kortex,
 * filtrando tareas abiertas en columnId: "next_action", assignee: "Studio"
 * y TASK_TYPE: studio_video_render.
 *
 * Garantías:
 *  - Fuerza DO_NOT_SEND_WA: true y AUDIO_ORIGINAL: MUTE_100_PERCENT.
 *  - Mantiene caché local en content-studio/inbox-drive/ para evitar descargas repetidas.
 *  - Maneja pausas con backoff ante errores de cuota RESOURCE_EXHAUSTED de Kortex.
 *  - Sube MP4, portada PNG y contact sheet PNG a 01_SALIDA_Y_CATALOGO
 *    (1RheHSAp8Q0aJvfbs-v_b0jW6rxhbdI5k) y mueve la tarea a waiting_for (Luis).
 *
 * Uso:
 *   node scripts/content-studio-worker.mjs
 *   node scripts/content-studio-worker.mjs --once
 *   node scripts/content-studio-worker.mjs --dry-run
 *   node scripts/content-studio-worker.mjs --dry-run --simulate-mode broll_only
 *   node scripts/content-studio-worker.mjs --dry-run --simulate-mode narrated_elevenlabs
 */

import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp as initializeAdminApp, cert, getApp as getAdminApp } from 'firebase-admin/app';
import { getFirestore as getAdminFirestore, FieldValue } from 'firebase-admin/firestore';
import {
  OUTPUT_FOLDER_ID,
  downloadFileById,
  getDriveFileInfo,
  pushFileToDrive,
} from '../content-studio/scripts/drive-sync.mjs';
import {
  verifyMetaSafeMp4,
} from '../content-studio/scripts/render-reel.mjs';
import {
  PEREZ_TOURS_MODEL_ID,
  PEREZ_TOURS_VOICE_ID,
  PEREZ_TOURS_VOICE_SETTINGS,
  getElevenLabsClient,
} from './elevenlabs-client.mjs';
import {
  DEFAULT_END_CARD_URL,
  DEFAULT_END_CARD_WHATSAPP,
  KORTEX_PROJECT_ID,
  KORTEX_PROJECT_NAME,
  STUDIO_ASSIGNEE,
  buildApprovalUpdate,
  buildClaimDoingUpdate,
  buildErrorUpdate,
  computeQuotaBackoffMs,
  isEligibleStudioTask,
  isKortexQuotaExhaustedError,
  markCatalogFilesUsed,
  parseStudioTaskDescription,
  validateStudioTaskSpec,
} from './content-studio-core.mjs';
import {
  loadRawCatalog,
  probeLocalMediaFile,
  syncCatalogAndMarkdownToDrive,
} from './raw-intake-scanner.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CONTENT_STUDIO_DIR = path.join(ROOT_DIR, 'content-studio');
const INBOX_DIR = path.join(CONTENT_STUDIO_DIR, 'inbox-drive');
const EXPORTS_DIR = path.join(CONTENT_STUDIO_DIR, 'exports');
const OUTBOX_DIR = path.join(EXPORTS_DIR, 'outbox');
const BG_MUSIC_PATH = path.join(CONTENT_STUDIO_DIR, 'audio', 'bg-music-soft.mp3');
const RENDER_REEL_SCRIPT = path.join(CONTENT_STUDIO_DIR, 'scripts', 'render-reel.mjs');

function parseCliArgs(argv) {
  const opts = {
    dryRun: false,
    once: false,
    simulateMode: null,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--dry-run') opts.dryRun = true;
    else if (token === '--once') opts.once = true;
    else if (token === '--help' || token === '-h') opts.help = true;
    else if (token === '--simulate-mode' && argv[i + 1]) {
      opts.simulateMode = argv[i + 1];
      i += 1;
    } else {
      throw new Error(`Opción no reconocida: ${token}`);
    }
  }
  if (opts.simulateMode && !['broll_only', 'narrated_elevenlabs'].includes(opts.simulateMode)) {
    throw new Error(
      `--simulate-mode inválido: "${opts.simulateMode}". Usa broll_only o narrated_elevenlabs.`
    );
  }
  return opts;
}

function getLocalDateYYYYMMDD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sleepAsync(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadServiceAccountCredential(envPathOrJson) {
  if (!envPathOrJson) return null;
  const trimmed = String(envPathOrJson).trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('{')) {
    return cert(JSON.parse(trimmed));
  }
  const absPath = path.resolve(ROOT_DIR, trimmed);
  if (!fs.existsSync(absPath)) {
    throw new Error(`No se encontró el archivo de credenciales de Kortex: ${absPath}`);
  }
  return cert(JSON.parse(fs.readFileSync(absPath, 'utf8')));
}

function initKortexDb() {
  const kortexProjectId = process.env.KORTEX_FIREBASE_PROJECT_ID;
  const kortexUserId = process.env.KORTEX_USER_ID;
  const kortexCredSource = process.env.KORTEX_SERVICE_ACCOUNT;
  if (!kortexProjectId || !kortexUserId || !kortexCredSource) {
    return null;
  }
  let app;
  try {
    app = getAdminApp('kortex-perez-tours-studio');
  } catch {
    app = initializeAdminApp(
      {
        credential: loadServiceAccountCredential(kortexCredSource),
        projectId: kortexProjectId,
      },
      'kortex-perez-tours-studio'
    );
  }
  return { db: getAdminFirestore(app), userId: kortexUserId };
}

function runCmd(cmd, args, label) {
  const res = spawnSync(cmd, args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 20 * 1024 * 1024,
  });
  if (res.status !== 0) {
    throw new Error(`${label} falló:\n${(res.stderr || res.stdout || '').trim()}`);
  }
  return res;
}

function probeDurationSec(filePath) {
  const res = runCmd(
    'ffprobe',
    [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    `ffprobe duration (${path.basename(filePath)})`
  );
  const val = Number.parseFloat((res.stdout || '').trim());
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function sanitizeFilename(name) {
  return path.basename(String(name || 'raw_file')).replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').trim();
}

function buildProportionalCaptions(text, durationSec) {
  const tokens = String(text || '')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return [];
  const weights = tokens.map((t) => Math.max(2, t.replace(/[^\p{L}\p{N}]/gu, '').length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const totalMs = Math.max(1000, Math.round(durationSec * 1000));
  let cur = 0;
  return tokens.map((tok, idx) => {
    const span =
      idx === tokens.length - 1
        ? totalMs - cur
        : Math.max(90, Math.round((weights[idx] / totalWeight) * totalMs));
    const startMs = cur;
    const endMs = Math.min(totalMs, cur + span);
    cur = endMs;
    const item = {
      text: idx === 0 ? tok : ` ${tok}`,
      startMs,
      endMs,
      timestampMs: Math.round((startMs + endMs) / 2),
      confidence: 0.95,
    };
    if (/[.?!]$/.test(tok)) item.pageBreakAfter = true;
    return item;
  });
}

async function generateElevenLabsVoiceover(scriptText, outMp3Path) {
  const client = getElevenLabsClient();
  const voiceId = process.env.ELEVENLABS_VOICE_ID || PEREZ_TOURS_VOICE_ID;
  const modelId = process.env.ELEVENLABS_MODEL_ID || PEREZ_TOURS_MODEL_ID;
  console.log(`[studio] Generando voz con ElevenLabs (voice_id=${voiceId}, model_id=${modelId})...`);

  const stream = await client.textToSpeech.convert(voiceId, {
    text: scriptText,
    modelId,
    outputFormat: 'mp3_44100_128',
    voiceSettings: PEREZ_TOURS_VOICE_SETTINGS,
  });
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }
  const buffer = Buffer.concat(chunks);
  if (buffer.length === 0) {
    throw new Error('ElevenLabs devolvió un archivo de audio vacío.');
  }
  fs.writeFileSync(outMp3Path, buffer);
  return { voiceId, modelId, bytes: buffer.length };
}

function buildMasterAudio({ voiceMp3Path, totalDurationSec, tmpDir }) {
  const masterWavPath = path.join(tmpDir, 'master-14lufs.wav');
  const fadeOutStart = Math.max(0.5, totalDurationSec - 1.5);
  const hasMusic = fs.existsSync(BG_MUSIC_PATH);

  if (voiceMp3Path && hasMusic) {
    const fc = [
      `[0:a]highpass=f=85,aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${totalDurationSec.toFixed(4)},atrim=0:${totalDurationSec.toFixed(4)},asplit=2[vo_mix][vo_sc]`,
      `[1:a]loudnorm=I=-18:TP=-1.5:LRA=6,apad=whole_dur=${totalDurationSec.toFixed(4)},atrim=0:${totalDurationSec.toFixed(4)}[mus_base]`,
      `[mus_base][vo_sc]sidechaincompress=threshold=0.015:ratio=2.8:attack=25:release=320:level_sc=1.4[mus_ducked]`,
      `[vo_mix][mus_ducked]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9,afade=t=out:st=${fadeOutStart.toFixed(4)}:d=1.5[aout]`,
    ].join(';');
    runCmd(
      'ffmpeg',
      [
        '-y',
        '-i', voiceMp3Path,
        '-stream_loop', '-1', '-t', totalDurationSec.toFixed(4), '-i', BG_MUSIC_PATH,
        '-filter_complex', fc,
        '-map', '[aout]',
        '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2',
        masterWavPath,
      ],
      'ffmpeg mix voice + music (-14 LUFS)'
    );
  } else if (voiceMp3Path) {
    runCmd(
      'ffmpeg',
      [
        '-y', '-i', voiceMp3Path,
        '-af', `highpass=f=85,apad=whole_dur=${totalDurationSec.toFixed(4)},atrim=0:${totalDurationSec.toFixed(4)},loudnorm=I=-14:TP=-1.5:LRA=9,afade=t=out:st=${fadeOutStart.toFixed(4)}:d=1.5`,
        '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2',
        masterWavPath,
      ],
      'ffmpeg voice loudnorm (-14 LUFS)'
    );
  } else {
    return null;
  }

  return masterWavPath;
}

function buildContainSegment({ asset, segDurSec, extraHoldSec, outPath }) {
  const totDur = segDurSec + extraHoldSec;
  const holdFilter = extraHoldSec > 0
    ? `,tpad=stop_mode=clone:stop_duration=${(extraHoldSec + 0.25).toFixed(3)}`
    : '';

  // Encuadre contain sobre fondo Ocean Navy (#0B2538) desenfocado con borde Caribbean Teal (#14B8A6)
  // AUDIO_ORIGINAL: MUTE_100_PERCENT -> siempre -an en cada segmento
  const baseContain = [
    'split=2[bgraw][fgraw]',
    '[bgraw]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:2,eq=brightness=-0.10[bg]',
    '[fgraw]scale=960:1700:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos,pad=iw+4:ih+4:2:2:color=#14B8A6[fg]',
    `[bg][fg]overlay=(W-w)/2:(H-h)/2${holdFilter},setsar=1,format=yuv420p[vout]`,
  ].join(';');

  if (asset.mediaType === 'foto') {
    const framesN = Math.max(30, Math.round(segDurSec * 30));
    const fc = [
      `[0:v]scale=1920:1920:force_original_aspect_ratio=decrease,pad=1920:1920:(ow-iw)/2:(oh-ih)/2:color=#0B2538,zoompan=z='1+0.05*min(on/${framesN},1)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${framesN}:s=1080x1920:fps=30,split=2[bgraw][fgraw]`,
      '[bgraw]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:2,eq=brightness=-0.10[bg]',
      '[fgraw]scale=960:1600:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos,pad=iw+4:ih+4:2:2:color=#14B8A6[fg]',
      `[bg][fg]overlay=(W-w)/2:(H-h)/2${holdFilter},setsar=1,format=yuv420p[vout]`,
    ].join(';');
    runCmd(
      'ffmpeg',
      ['-y', '-i', asset.localPath, '-filter_complex', fc, '-map', '[vout]', '-an', '-t', totDur.toFixed(4), '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', outPath],
      `ffmpeg foto segment (${path.basename(asset.localPath)})`
    );
    return;
  }

  const srcDur = asset.durationSec || probeDurationSec(asset.localPath);
  const trimStart = srcDur > 2.5 ? 0.25 : 0.0;
  const usable = Math.max(0.5, srcDur - trimStart - 0.03);
  const ptsScale = segDurSec > usable ? segDurSec / usable : 1.0;
  const trimEnd = Math.min(srcDur - 0.02, trimStart + segDurSec / ptsScale);
  const fc = `[0:v]trim=start=${trimStart.toFixed(4)}:end=${trimEnd.toFixed(4)},setpts=${ptsScale.toFixed(5)}*(PTS-STARTPTS),fps=30,${baseContain}`;

  runCmd(
    'ffmpeg',
    ['-y', '-i', asset.localPath, '-filter_complex', fc, '-map', '[vout]', '-an', '-t', totDur.toFixed(4), '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', outPath],
    `ffmpeg video segment (${path.basename(asset.localPath)})`
  );
}

function buildMontageVideo({ assets, activeDurationSec, closingDurationSec, tmpDir }) {
  const cf = assets.length > 1 ? 0.25 : 0;
  const totalOverlap = cf * Math.max(0, assets.length - 1);
  const perClipDur = (activeDurationSec + totalOverlap) / assets.length;
  const segPaths = [];

  for (let i = 0; i < assets.length; i += 1) {
    const outPath = path.join(tmpDir, `seg_${i}.mp4`);
    const extraHold = i === assets.length - 1 ? closingDurationSec : 0;
    buildContainSegment({
      asset: assets[i],
      segDurSec: perClipDur,
      extraHoldSec: extraHold,
      outPath,
    });
    segPaths.push(outPath);
  }

  const montagePath = path.join(tmpDir, 'montage-916.mp4');
  if (segPaths.length === 1) {
    runCmd(
      'ffmpeg',
      ['-y', '-i', segPaths[0], '-c:v', 'copy', '-an', montagePath],
      'ffmpeg copy single segment'
    );
    return { montagePath, durationSec: probeDurationSec(montagePath) };
  }

  const inputs = [];
  const normParts = [];
  const xfParts = [];
  let cum = 0;
  let vCur = '[vn0]';

  for (let i = 0; i < segPaths.length; i += 1) {
    const d = probeDurationSec(segPaths[i]);
    inputs.push('-i', segPaths[i]);
    normParts.push(`[${i}:v]fps=30,settb=1/15360,setsar=1,format=yuv420p[vn${i}]`);
    if (i === 0) {
      cum = d;
    } else {
      const offset = Math.max(0.1, cum - cf);
      const vNext = `[vx${i}]`;
      xfParts.push(`${vCur}[vn${i}]xfade=transition=fade:duration=${cf.toFixed(2)}:offset=${offset.toFixed(4)}${vNext}`);
      cum = offset + d;
      vCur = vNext;
    }
  }

  const fc = `${[...normParts, ...xfParts].join(';')};${vCur}format=yuv420p[vfinal]`;
  runCmd(
    'ffmpeg',
    ['-y', ...inputs, '-filter_complex', fc, '-map', '[vfinal]', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', montagePath],
    'ffmpeg montage xfade'
  );
  return { montagePath, durationSec: probeDurationSec(montagePath) };
}

function buildReelProps({ spec, montagePath, masterWavPath, totalDurationSec, closingDurationSec, captions }) {
  return {
    videoMode: spec.videoMode,
    skipLoudnorm: true,
    videoSrc: montagePath.replace(/\\/g, '/'),
    ...(masterWavPath ? { voiceSrc: masterWavPath.replace(/\\/g, '/') } : {}),
    voiceVolume: 1,
    badgeText: 'PEREZ TOURS & TRANSFERS · PUERTO PLATA',
    overlayText1:
      spec.overlayText1 || 'Private Puerto Plata excursions with Carlos Perez',
    overlayText2:
      spec.overlayText2 || 'Pickup at the main front gate of Amber Cove and Taino Bay',
    overlayText3:
      spec.overlayText3 || 'Certified park guides lead every waterfall adventure',
    overlayCta: spec.overlayCta || 'Book your private excursion online',
    endCardTitle: spec.endCardTitle || 'Explore Puerto Plata With Carlos Perez',
    endCardBookingUrl: DEFAULT_END_CARD_URL,
    endCardWhatsapp: DEFAULT_END_CARD_WHATSAPP,
    durationSec: Number(totalDurationSec.toFixed(2)),
    endCardDurationSec: closingDurationSec,
    ...(captions && captions.length > 0 ? { captions } : {}),
  };
}

function buildSimulatedTask(mode) {
  if (mode === 'narrated_elevenlabs') {
    return {
      id: 'sim-prz-narrated-elevenlabs',
      parentProjectId: KORTEX_PROJECT_ID,
      columnId: 'next_action',
      assignee: STUDIO_ASSIGNEE,
      archived: false,
      title: '[SIM] Perez Tours narrated Reel 9:16',
      description: [
        'TASK_TYPE: studio_video_render',
        'DO_NOT_SEND_WA: true',
        'VIDEO_MODE: narrated_elevenlabs',
        'AUDIO_ORIGINAL: MUTE_100_PERCENT',
        'RAW_FILE_IDS: 1AbCdEfGhIjKlMnOpQrStUvWxYz012345, 1ZyXwVuTsRqPoNmLkJiHgFeDcBa987654',
        'OVERLAY_TEXT_1: Private Puerto Plata excursions with Carlos Perez',
        'OVERLAY_TEXT_2: Pickup right at the main front gate of Amber Cove and Taino Bay',
        'OVERLAY_TEXT_3: Certified park guides lead every Damajagua waterfall jump',
        'OVERLAY_CTA: Reserve your private excursion online today',
        'END_CARD_TITLE: Explore Puerto Plata With Carlos Perez',
        'NARRATION_SCRIPT: Carlos Perez welcomes your family right at the main front gate of Amber Cove and Taino Bay for your private transfer in Puerto Plata, while certified park guides lead every waterfall jump and zipline run safely.',
        'OUTPUT_NAME: sim_prz_reel_narrated',
      ].join('\n'),
    };
  }
  return {
    id: 'sim-prz-broll-only',
    parentProjectId: KORTEX_PROJECT_ID,
    columnId: 'next_action',
    assignee: STUDIO_ASSIGNEE,
    archived: false,
    title: '[SIM] Perez Tours silent B-roll Reel 9:16',
    description: [
      'TASK_TYPE: studio_video_render',
      'DO_NOT_SEND_WA: true',
      'VIDEO_MODE: broll_only',
      'AUDIO_ORIGINAL: MUTE_100_PERCENT',
      'RAW_FILE_IDS: 1AbCdEfGhIjKlMnOpQrStUvWxYz012345, 1ZyXwVuTsRqPoNmLkJiHgFeDcBa987654',
      'OVERLAY_TEXT_1: Tours privados en Puerto Plata con Carlos Perez',
      'OVERLAY_TEXT_2: Recogida puntual en el portón principal de Amber Cove y Taino Bay',
      'OVERLAY_TEXT_3: El personal especializado de cada parque lidera cascadas y snorkel',
      'OVERLAY_CTA: Reserva tu traslado privado hoy mismo',
      'END_CARD_TITLE: Viaja Seguro Con Carlos Perez',
      'OUTPUT_NAME: sim_prz_reel_broll',
    ].join('\n'),
  };
}

function saveQuotaPendingCheckpoint(taskId, payload) {
  fs.mkdirSync(OUTBOX_DIR, { recursive: true });
  const checkpointPath = path.join(OUTBOX_DIR, `${taskId}.quota-pending.json`);
  fs.writeFileSync(checkpointPath, JSON.stringify(payload, null, 2), 'utf8');
  console.warn(
    `[studio][quota] Cuota Kortex RESOURCE_EXHAUSTED detectada. Estado guardado localmente en ${checkpointPath}`
  );
  return checkpointPath;
}

async function safeUpdateKortexTask(docRef, taskId, updatePayload) {
  try {
    await docRef.update(updatePayload);
    return { updated: true, quotaPaused: false };
  } catch (err) {
    if (isKortexQuotaExhaustedError(err)) {
      const pauseMs = computeQuotaBackoffMs(1);
      saveQuotaPendingCheckpoint(taskId, {
        taskId,
        savedAt: new Date().toISOString(),
        reason: 'RESOURCE_EXHAUSTED',
        pauseMs,
        pendingUpdate: updatePayload,
      });
      return { updated: false, quotaPaused: true, pauseMs };
    }
    throw err;
  }
}

async function runDryRunForTask(taskDoc) {
  const spec = parseStudioTaskDescription(taskDoc.description);
  const errors = validateStudioTaskSpec(spec);
  if (errors.length > 0) {
    throw new Error(`Validación de especificación falló:\n  - ${errors.join('\n  - ')}`);
  }

  fs.mkdirSync(OUTBOX_DIR, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prz-studio-dryrun-'));
  try {
    const captions =
      spec.videoMode === 'narrated_elevenlabs'
        ? buildProportionalCaptions(spec.narrationScript, 14)
        : [];
    const reelProps = buildReelProps({
      spec,
      montagePath: 'DRY_RUN_LOCAL://montage-916.mp4',
      masterWavPath:
        spec.videoMode === 'narrated_elevenlabs'
          ? 'DRY_RUN_LOCAL://master-14lufs.wav'
          : null,
      totalDurationSec: spec.videoMode === 'narrated_elevenlabs' ? 17 : 12,
      closingDurationSec: 3,
      captions,
    });

    const reelPropsPath = path.join(tmpDir, 'reel.props.json');
    fs.writeFileSync(reelPropsPath, JSON.stringify(reelProps, null, 2), 'utf8');

    runCmd(
      process.execPath,
      [RENDER_REEL_SCRIPT, '--props', reelPropsPath, '--validate-only'],
      'render-reel.mjs --validate-only'
    );

    const existingCatalog = loadRawCatalog();
    const simulatedCatalog = markCatalogFilesUsed(existingCatalog, spec.rawFileIds, {
      taskId: taskDoc.id,
      outputName: `${spec.outputName}.mp4`,
    });
    const approval = buildApprovalUpdate({
      outputName: spec.outputName,
      videoMode: spec.videoMode,
      videoUrl: `DRY_RUN_DRIVE://${spec.outputName}.mp4`,
      coverUrl: `DRY_RUN_DRIVE://${spec.outputName}-cover.png`,
      contactSheetUrl: `DRY_RUN_DRIVE://${spec.outputName}-contact-sheet.png`,
      durationSec: reelProps.durationSec,
      lufs: -14,
      usedRawIds: spec.rawFileIds,
    });

    const report = {
      dryRun: true,
      kortexProjectName: KORTEX_PROJECT_NAME,
      kortexProjectId: KORTEX_PROJECT_ID,
      outputFolderId: OUTPUT_FOLDER_ID,
      taskId: taskDoc.id,
      spec,
      elevenLabsCreditsSpent: 0,
      driveUploadsPerformed: 0,
      kortexWritesPerformed: 0,
      whatsappMessagesSent: 0,
      brandValidation: 'passed',
      metaNormalizationSpec:
        spec.videoMode === 'broll_only'
          ? '1080x1920 yuv420p TV range BT.709 H.264 High@4.1 30fps CFR -an (MUTE 100%) +faststart'
          : '1080x1920 yuv420p TV range BT.709 H.264 High@4.1 30fps CFR AAC 48kHz stereo -14 LUFS +faststart',
      wouldUpdateCatalogUsedCount: simulatedCatalog.entries.filter((e) => e.status === 'usado').length,
      approvalGatePreview: approval,
    };

    const reportPath = path.join(OUTBOX_DIR, `${taskDoc.id}.studio-dry-run.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
    console.log(`[studio][dry-run] OK (${spec.videoMode}) -> ${reportPath}`);
    console.log(
      `[studio][dry-run] Compuerta de aprobación: columnId="${approval.update.columnId}", assignee="${approval.update.assignee}" (DO_NOT_SEND_WA=true).`
    );
    return report;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function processStudioTask({ db, docRef, taskDoc, dryRun = false }) {
  if (dryRun) {
    return runDryRunForTask(taskDoc);
  }

  let currentStep = 'claim_doing';
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prz-studio-worker-'));

  try {
    const claimRes = await safeUpdateKortexTask(docRef, taskDoc.id, buildClaimDoingUpdate());
    if (claimRes.quotaPaused) {
      return { status: 'quota_paused', taskId: taskDoc.id, pauseMs: claimRes.pauseMs };
    }
    currentStep = 'parse_and_validate';

    const spec = parseStudioTaskDescription(taskDoc.description);
    const errors = validateStudioTaskSpec(spec);
    if (errors.length > 0) {
      throw new Error(`Validación de marca/especificación rechazada:\n- ${errors.join('\n- ')}`);
    }

    currentStep = 'download_raws';
    const assets = [];
    for (const fileId of spec.rawFileIds) {
      const info = getDriveFileInfo(fileId);
      const safeName = sanitizeFilename(info?.name || `${fileId}.mp4`);
      const localPath = path.join(INBOX_DIR, safeName);
      downloadFileById(fileId, localPath, { expectedSize: info?.size });
      const mediaInfo = probeLocalMediaFile(localPath, info?.mimeType || '');
      assets.push({ id: fileId, name: safeName, localPath, ...mediaInfo });
    }

    const closingDurationSec = 3.0;
    let voiceMp3Path = null;
    let captions = [];
    let activeDurationSec = Math.max(9.0, Math.min(18.0, assets.length * 3.5));

    if (spec.videoMode === 'narrated_elevenlabs') {
      currentStep = 'elevenlabs_tts';
      voiceMp3Path = path.join(tmpDir, 'voiceover.mp3');
      await generateElevenLabsVoiceover(spec.narrationScript, voiceMp3Path);
      const voiceDur = probeDurationSec(voiceMp3Path);
      activeDurationSec = Math.max(6.0, voiceDur + 0.35);
      captions = buildProportionalCaptions(spec.narrationScript, voiceDur);
    }

    currentStep = 'build_montage_and_audio';
    const { montagePath, durationSec: montageDur } = buildMontageVideo({
      assets,
      activeDurationSec,
      closingDurationSec,
      tmpDir,
    });
    const masterWavPath =
      spec.videoMode === 'narrated_elevenlabs'
        ? buildMasterAudio({
            voiceMp3Path,
            totalDurationSec: montageDur,
            tmpDir,
          })
        : null;

    currentStep = 'render_mp4_cover_and_contact_sheet';
    const dateKey = getLocalDateYYYYMMDD();
    const outDir = path.join(EXPORTS_DIR, dateKey);
    fs.mkdirSync(outDir, { recursive: true });

    const reelProps = buildReelProps({
      spec,
      montagePath,
      masterWavPath,
      totalDurationSec: montageDur,
      closingDurationSec,
      captions,
    });

    const reelPropsPath = path.join(outDir, `${spec.outputName}.props.json`);
    fs.writeFileSync(reelPropsPath, JSON.stringify(reelProps, null, 2), 'utf8');

    const coverFileName = `${spec.outputName}-cover.png`;
    const contactSheetFileName = `${spec.outputName}-contact-sheet.png`;

    runCmd(
      process.execPath,
      [
        RENDER_REEL_SCRIPT,
        '--props', reelPropsPath,
        '--out-dir', outDir,
        '--name', spec.outputName,
        '--cover-name', coverFileName,
        '--contact-sheet-name', contactSheetFileName,
      ],
      'render-reel.mjs'
    );

    const finalMp4Path = path.join(outDir, `${spec.outputName}.mp4`);
    const finalCoverPath = path.join(outDir, coverFileName);
    const finalContactSheetPath = path.join(outDir, contactSheetFileName);

    const verification = verifyMetaSafeMp4(finalMp4Path, {
      expectAudio: spec.videoMode === 'narrated_elevenlabs',
    });
    if (!verification.ok) {
      throw new Error(`Fallo verificación post-render:\n- ${verification.errors.join('\n- ')}`);
    }
    const finalDurationSec = probeDurationSec(finalMp4Path);
    const finalLufs = verification.integratedLufs ?? -14;

    currentStep = 'upload_to_drive';
    const targetFolderId = process.env.OUTPUT_FOLDER_ID || OUTPUT_FOLDER_ID;
    const mp4Upload = pushFileToDrive(finalMp4Path, {
      folderId: targetFolderId,
      remoteFileName: `${spec.outputName}.mp4`,
    });
    const coverUpload = pushFileToDrive(finalCoverPath, {
      folderId: targetFolderId,
      remoteFileName: coverFileName,
    });
    const contactSheetUpload = pushFileToDrive(finalContactSheetPath, {
      folderId: targetFolderId,
      remoteFileName: contactSheetFileName,
    });

    currentStep = 'update_catalog';
    const catalog = loadRawCatalog();
    const updatedCatalog = markCatalogFilesUsed(catalog, spec.rawFileIds, {
      taskId: taskDoc.id,
      outputName: `${spec.outputName}.mp4`,
    });
    syncCatalogAndMarkdownToDrive(updatedCatalog, { dryRun: false });

    currentStep = 'kortex_approval_gate';
    const approval = buildApprovalUpdate({
      outputName: spec.outputName,
      videoMode: spec.videoMode,
      videoUrl: mp4Upload.viewUrl,
      coverUrl: coverUpload.viewUrl,
      contactSheetUrl: contactSheetUpload.viewUrl,
      durationSec: finalDurationSec,
      lufs: finalLufs,
      usedRawIds: spec.rawFileIds,
    });
    await safeUpdateKortexTask(docRef, taskDoc.id, {
      ...approval.update,
      comments: FieldValue.arrayUnion(approval.comment),
    });

    console.log(
      `[studio] Completado "${spec.outputName}" (${finalDurationSec.toFixed(2)}s) -> waiting_for / Luis`
    );
    return {
      status: 'awaiting_approval',
      taskId: taskDoc.id,
      mp4Upload,
      coverUpload,
      contactSheetUpload,
    };
  } catch (err) {
    console.error(`[studio] Error en tarea ${taskDoc.id} (paso: ${currentStep}): ${err.message}`);
    if (isKortexQuotaExhaustedError(err)) {
      const pauseMs = computeQuotaBackoffMs(1);
      saveQuotaPendingCheckpoint(taskDoc.id, {
        taskId: taskDoc.id,
        step: currentStep,
        savedAt: new Date().toISOString(),
        error: err.message,
        pauseMs,
      });
      return { status: 'quota_paused', taskId: taskDoc.id, step: currentStep, pauseMs };
    }
    const errUpdate = buildErrorUpdate({
      errorMessage: err.message,
      step: currentStep,
    });
    if (docRef && db) {
      await safeUpdateKortexTask(docRef, taskDoc.id, {
        ...errUpdate.update,
        comments: FieldValue.arrayUnion(errUpdate.comment),
      });
    }
    return { status: 'error_escalated', taskId: taskDoc.id, step: currentStep, error: err.message };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function printHelp() {
  console.log(`Perez Tours & Transfers — content-studio-worker.mjs

Uso:
  node scripts/content-studio-worker.mjs [opciones]

Opciones:
  --once                              Revisa tareas elegibles una sola vez y termina
  --dry-run                           No gasta créditos ElevenLabs, no sube a Drive ni escribe en Kortex
  --simulate-mode <modo>              Simula una tarea (broll_only | narrated_elevenlabs)
  --help, -h                          Muestra esta ayuda`);
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  if (opts.simulateMode) {
    const simTask = buildSimulatedTask(opts.simulateMode);
    await runDryRunForTask(simTask);
    return;
  }

  const kortex = initKortexDb();
  if (!kortex) {
    if (opts.dryRun) {
      console.warn(
        '[studio][dry-run] Variables KORTEX_FIREBASE_PROJECT_ID / KORTEX_USER_ID / KORTEX_SERVICE_ACCOUNT no presentes en .env; ejecutando simulación local dry-run en ambos modos (broll_only + narrated_elevenlabs)...'
      );
      await runDryRunForTask(buildSimulatedTask('broll_only'));
      await runDryRunForTask(buildSimulatedTask('narrated_elevenlabs'));
      return;
    }
    throw new Error(
      'Faltan variables KORTEX_FIREBASE_PROJECT_ID, KORTEX_USER_ID o KORTEX_SERVICE_ACCOUNT en .env'
    );
  }

  const query = kortex.db
    .collection('tasks')
    .where('parentProjectId', '==', KORTEX_PROJECT_ID)
    .where('columnId', '==', 'next_action');

  if (opts.once) {
    try {
      const snap = await query.get();
      const eligible = snap.docs.filter((d) =>
        isEligibleStudioTask({ id: d.id, ...d.data() }, { expectedUserId: kortex.userId })
      );
      console.log(
        `[studio] Escaneo único en "${KORTEX_PROJECT_NAME}" (${KORTEX_PROJECT_ID}): ${snap.size} tareas next_action, ${eligible.length} elegibles para Studio.`
      );
      for (const d of eligible) {
        await processStudioTask({
          db: kortex.db,
          docRef: d.ref,
          taskDoc: { id: d.id, ...d.data() },
          dryRun: opts.dryRun,
        });
      }
    } catch (err) {
      if (isKortexQuotaExhaustedError(err)) {
        const pauseMs = computeQuotaBackoffMs(1);
        console.warn(
          `[studio][quota] Cuota RESOURCE_EXHAUSTED al consultar Kortex (--once). Pausa recomendada: ${Math.round(pauseMs / 1000)}s.`
        );
        return;
      }
      throw err;
    }
    return;
  }

  const inFlight = new Set();
  let quotaFailures = 0;

  const startListener = () => {
    console.log(
      `[studio] Escuchando Kortex "${KORTEX_PROJECT_NAME}" (${KORTEX_PROJECT_ID}) para assignee="${STUDIO_ASSIGNEE}"${opts.dryRun ? ' [DRY-RUN]' : ''}...`
    );

    const unsubscribe = query.onSnapshot(
      async (snapshot) => {
        quotaFailures = 0;
        for (const change of snapshot.docChanges()) {
          if (change.type === 'removed') continue;
          const docSnap = change.doc;
          const data = { id: docSnap.id, ...docSnap.data() };
          if (!isEligibleStudioTask(data, { expectedUserId: kortex.userId })) continue;
          if (inFlight.has(docSnap.id)) continue;

          inFlight.add(docSnap.id);
          try {
            const res = await processStudioTask({
              db: kortex.db,
              docRef: docSnap.ref,
              taskDoc: data,
              dryRun: opts.dryRun,
            });
            if (res?.status === 'quota_paused') {
              quotaFailures += 1;
              const pauseMs = computeQuotaBackoffMs(quotaFailures);
              console.warn(
                `[studio][quota] Pausando listener Kortex por ${Math.round(pauseMs / 1000)}s tras RESOURCE_EXHAUSTED...`
              );
              unsubscribe();
              await sleepAsync(pauseMs);
              startListener();
              return;
            }
          } finally {
            inFlight.delete(docSnap.id);
          }
        }
      },
      async (err) => {
        if (isKortexQuotaExhaustedError(err)) {
          quotaFailures += 1;
          const pauseMs = computeQuotaBackoffMs(quotaFailures);
          console.warn(
            `[studio][quota] Listener Kortex recibió RESOURCE_EXHAUSTED (intento ${quotaFailures}). Pausando ${Math.round(pauseMs / 1000)}s antes de reconectar...`
          );
          unsubscribe();
          await sleepAsync(pauseMs);
          startListener();
          return;
        }
        console.error(`[studio] Error en listener onSnapshot de Kortex: ${err.message}`);
      }
    );
  };

  startListener();
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  main().catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
