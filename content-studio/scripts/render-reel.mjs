#!/usr/bin/env node
/**
 * Perez Tours & Transfers — Renderizador Meta-safe de Reels 9:16 (PerezToursReel916)
 *
 * Especificación:
 *  - Contenedor MP4 1080x1920 (9:16), 30 fps CFR, +faststart
 *  - H.264 High@4.1, yuv420p, rango tv, espacio de color BT.709
 *  - Audio original silenciado al 100% (AUDIO_ORIGINAL: MUTE_100_PERCENT):
 *      * narrated_elevenlabs: reemplazo total con voz ElevenLabs ImcEJL2XLPEuXxA2j7Lt
 *        mezclada en AAC 48 kHz estéreo normalizada a -14 LUFS
 *      * broll_only: -an (sin pista de audio)
 *  - Verificación post-render obligatoria con ffprobe + ebur128
 *  - Generación de portada PNG y contact sheet PNG
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateBrandRules } from '../../scripts/content-studio-core.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_STUDIO_DIR = path.resolve(__dirname, '..');
const WORKSPACE_DIR = path.resolve(CONTENT_STUDIO_DIR, '..');
const BRAND_RULES_PATH = path.join(CONTENT_STUDIO_DIR, 'brand', 'brand-rules.json');
const REMOTION_TEMPLATE_DIR = path.join(CONTENT_STUDIO_DIR, 'templates', 'remotion');
const REMOTION_ENTRY = path.join(REMOTION_TEMPLATE_DIR, 'src', 'index.ts');
const DEFAULT_PROPS_PATH = path.join(REMOTION_TEMPLATE_DIR, 'reel-props.json');
const EXPORTS_DIR = path.join(CONTENT_STUDIO_DIR, 'exports');
const LOCAL_NODE_MODULES = path.join(WORKSPACE_DIR, 'node_modules');
const SHARED_NODE_MODULES = path.join(
  WORKSPACE_DIR,
  'ai-video-editor',
  'remotion',
  'node_modules'
);

const MIME_MAP = {
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function getLocalDateYYYYMMDD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseCliArgs(argv) {
  const opts = {
    composition: 'PerezToursReel916',
    propsPath: DEFAULT_PROPS_PATH,
    outDir: null,
    date: getLocalDateYYYYMMDD(),
    name: 'perez-tours-reel',
    coverName: null,
    contactSheetName: null,
    validateOnly: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      opts.help = true;
    } else if (token === '--validate-only') {
      opts.validateOnly = true;
    } else if (token === '--composition' && argv[i + 1]) {
      opts.composition = argv[i + 1];
      i += 1;
    } else if (token === '--props' && argv[i + 1]) {
      opts.propsPath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (token === '--out-dir' && argv[i + 1]) {
      opts.outDir = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    } else if (token === '--date' && argv[i + 1]) {
      opts.date = argv[i + 1];
      i += 1;
    } else if (token === '--name' && argv[i + 1]) {
      opts.name = argv[i + 1].replace(/\.mp4$/i, '');
      i += 1;
    } else if (token === '--cover-name' && argv[i + 1]) {
      opts.coverName = argv[i + 1];
      i += 1;
    } else if (token === '--contact-sheet-name' && argv[i + 1]) {
      opts.contactSheetName = argv[i + 1];
      i += 1;
    } else {
      throw new Error(`Opción no reconocida o incompleta: ${token}`);
    }
  }

  if (!opts.outDir) {
    opts.outDir = path.join(EXPORTS_DIR, opts.date);
  }
  if (!opts.coverName) {
    opts.coverName = `${opts.name}-cover.png`;
  }
  if (!opts.contactSheetName) {
    opts.contactSheetName = `${opts.name}-contact-sheet.png`;
  }
  return opts;
}

function loadJson(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`No se encontró ${label}: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function validateReelProps(props, brandRules = {}) {
  const errors = [];
  const specFromProps = {
    overlayText1: props.overlayText1 ?? props.hookText ?? '',
    overlayText2: props.overlayText2 ?? props.subText ?? '',
    overlayText3: props.overlayText3 ?? '',
    overlayCta: props.overlayCta ?? props.ctaText ?? props.endCardCtaLabel ?? '',
    endCardTitle: props.endCardTitle ?? props.endCardHeadline ?? '',
    narrationScript: props.narrationScript ?? '',
  };

  errors.push(...validateBrandRules(specFromProps));

  const textEntries = [
    ['badgeText', props.badgeText],
    ['locationTag', props.locationTag],
    ['overlayText1', specFromProps.overlayText1],
    ['overlayText2', specFromProps.overlayText2],
    ['overlayText3', specFromProps.overlayText3],
    ['overlayCta', specFromProps.overlayCta],
    ['endCardTitle', specFromProps.endCardTitle],
    ['endCardHeadline', props.endCardHeadline],
    ['endCardSubline', props.endCardSubline],
    ['endCardCtaLabel', props.endCardCtaLabel],
  ];

  if (Array.isArray(props.scenes)) {
    props.scenes.forEach((scene, idx) => {
      if (scene?.polaroidCaption) {
        textEntries.push([`scenes[${idx}].polaroidCaption`, scene.polaroidCaption]);
      }
    });
  }

  if (Array.isArray(props.chips)) {
    props.chips.forEach((chip, idx) => {
      if (chip?.text) {
        textEntries.push([`chips[${idx}].text`, chip.text]);
      }
    });
  }

  if (Array.isArray(props.captions)) {
    props.captions.forEach((cap, idx) => {
      textEntries.push([`captions[${idx}].text`, cap?.text]);
      if (Array.isArray(cap?.words)) {
        cap.words.forEach((word, wIdx) => {
          textEntries.push([`captions[${idx}].words[${wIdx}].text`, word?.text]);
        });
      }
    });
  }

  const brandChecks = Array.isArray(brandRules?.validationRules?.checks)
    ? brandRules.validationRules.checks
    : [];

  for (const [field, rawValue] of textEntries) {
    if (typeof rawValue !== 'string' || !rawValue.trim()) continue;
    for (const check of brandChecks) {
      if (!Array.isArray(check.forbiddenPatterns)) continue;
      for (const pattern of check.forbiddenPatterns) {
        const re = new RegExp(pattern, 'i');
        if (re.test(rawValue)) {
          const msg = `[${field}] viola regla "${check.id}" (${check.rule}): "${rawValue}"`;
          if (!errors.includes(msg)) {
            errors.push(msg);
          }
        }
      }
    }
  }

  return errors;
}

function resolveLocalFile(src, propsDir) {
  if (!src || typeof src !== 'string') return null;
  if (/^https?:\/\//i.test(src) || src.startsWith('data:') || src.startsWith('DRY_RUN_')) {
    return null;
  }

  const candidates = [
    path.isAbsolute(src) ? src : path.resolve(propsDir, src),
    path.resolve(WORKSPACE_DIR, src),
    path.resolve(CONTENT_STUDIO_DIR, src),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  throw new Error(`No se encontró el archivo multimedia "${src}"`);
}

function probeDurationSec(filePath) {
  const res = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf8', windowsHide: true }
  );

  if (res.status !== 0) return 0;
  const parsed = Number.parseFloat((res.stdout || '').trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function computeExactReelDurationSec({
  explicitDurationSec = null,
  sourceDurationSec = 0,
  voiceDurationSec = 0,
  endCardDurationSec = 2.8,
  fps = 30,
}) {
  if (typeof explicitDurationSec === 'number' && explicitDurationSec > 0) {
    return Math.ceil(explicitDurationSec * fps) / fps;
  }
  if (voiceDurationSec > 0) {
    const raw = voiceDurationSec + 0.35 + endCardDurationSec;
    return Math.ceil(raw * fps) / fps;
  }
  return Math.ceil(computeTargetDurationSec(null, sourceDurationSec) * fps) / fps;
}

/**
 * Smooth volume envelope for bg-music-soft.mp3 (no aggressive sidechaincompress pumping):
 * - Constant -18 dB (~0.1259) under narration
 * - Smooth 1.0s linear ramp up to -12 dB (~0.2512) at END_CARD entry
 * - Applied with fade-in 0.4s and fade-out 0.8s separately
 */
export function buildSmoothMusicVolumeExpr({
  endCardStartSec,
  rampSec = 1.0,
  voiceBedGain = 0.125893, // -18 dB
  endCardGain = 0.251189,  // -12 dB
}) {
  const start = Math.max(0, Number(endCardStartSec.toFixed(3)));
  const r = Math.max(0.1, Number(rampSec.toFixed(3)));
  const delta = (endCardGain - voiceBedGain).toFixed(6);
  const v = voiceBedGain.toFixed(6);
  const e = endCardGain.toFixed(6);
  return `if(lt(t,${start}),${v},if(lt(t,${(start + r).toFixed(3)}),${v}+${delta}*(t-${start})/${r},${e}))`;
}

function computeTargetDurationSec(explicitDurationSec, sourceDurationSec) {
  if (typeof explicitDurationSec === 'number' && explicitDurationSec > 0) {
    return explicitDurationSec;
  }
  if (sourceDurationSec > 0 && sourceDurationSec < 8) {
    const loops = Math.ceil(8 / sourceDurationSec);
    return Math.min(12, Math.max(8, Number((sourceDurationSec * loops).toFixed(2))));
  }
  if (sourceDurationSec >= 8) {
    return Math.min(sourceDurationSec, 45);
  }
  return 15;
}

export function mixAudioTo14Lufs({
  audioPath,
  voicePath,
  voiceVolume = 1,
  durationSec,
  endCardDurationSec = 2.8,
  outWavPath,
}) {
  const fadeOutStart = Math.max(0.4, durationSec - 0.8);
  const endCardStartSec = Math.max(0.5, durationSec - endCardDurationSec);
  const args = ['-y'];
  let filterComplex = '';

  if (audioPath && voicePath) {
    const volExpr = buildSmoothMusicVolumeExpr({ endCardStartSec, rampSec: 1.0 });
    args.push('-stream_loop', '-1', '-t', String(durationSec), '-i', audioPath);
    args.push('-i', voicePath);
    filterComplex = [
      `[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume='${volExpr}':eval=frame,afade=t=in:st=0:d=0.4,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.8,apad=whole_dur=${durationSec},atrim=0:${durationSec}[bg]`,
      `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=350|350,volume=${voiceVolume},apad=whole_dur=${durationSec},atrim=0:${durationSec}[vo]`,
      `[bg][vo]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=7[outa]`,
    ].join(';');
  } else if (voicePath) {
    args.push('-i', voicePath);
    filterComplex = `[0:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=350|350,volume=${voiceVolume},apad=whole_dur=${durationSec},atrim=0:${durationSec},afade=t=in:st=0:d=0.4,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.8,loudnorm=I=-14:TP=-1.5:LRA=7[outa]`;
  } else if (audioPath) {
    const volExpr = buildSmoothMusicVolumeExpr({ endCardStartSec, rampSec: 1.0 });
    args.push('-stream_loop', '-1', '-t', String(durationSec), '-i', audioPath);
    filterComplex = `[0:a]aformat=sample_rates=48000:channel_layouts=stereo,volume='${volExpr}':eval=frame,afade=t=in:st=0:d=0.4,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.8,apad=whole_dur=${durationSec},atrim=0:${durationSec},loudnorm=I=-14:TP=-1.5:LRA=7[outa]`;
  }

  args.push(
    '-filter_complex',
    filterComplex,
    '-map',
    '[outa]',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'pcm_s16le',
    outWavPath
  );

  const res = spawnSync('ffmpeg', args, { encoding: 'utf8', windowsHide: true });
  if (res.status !== 0) {
    throw new Error(`ffmpeg falló al mezclar audio a -14 LUFS:\n${res.stderr}`);
  }
}

export function buildMetaNormalizeFfmpegArgs({
  videoPath,
  wavPath = null,
  finalMp4Path,
}) {
  const args = ['-y', '-i', videoPath];
  if (wavPath) {
    args.push('-i', wavPath, '-map', '0:v:0', '-map', '1:a:0');
  } else {
    // AUDIO_ORIGINAL: MUTE_100_PERCENT -> en broll_only nunca se mapea 0:a, se fuerza -an
    args.push('-map', '0:v:0', '-an');
  }

  args.push(
    '-vf',
    'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=#0B2538,scale=in_range=full:out_range=tv,format=yuv420p',
    '-r',
    '30',
    '-fps_mode',
    'cfr',
    '-c:v',
    'libx264',
    '-profile:v',
    'high',
    '-level:v',
    '4.1',
    '-pix_fmt',
    'yuv420p',
    '-preset',
    'medium',
    '-crf',
    '18',
    '-color_range',
    'tv',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709'
  );

  if (wavPath) {
    args.push(
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-shortest'
    );
  }

  args.push('-movflags', '+faststart', finalMp4Path);
  return args;
}

export function normalizeFinalMp4ForMeta({
  videoPath,
  wavPath = null,
  finalMp4Path,
}) {
  const args = buildMetaNormalizeFfmpegArgs({ videoPath, wavPath, finalMp4Path });
  const res = spawnSync('ffmpeg', args, { encoding: 'utf8', windowsHide: true });

  if (res.status !== 0) {
    throw new Error(
      `ffmpeg falló al normalizar MP4 para Meta (1080x1920 yuv420p BT.709 High@4.1):\n${res.stderr}`
    );
  }
}

export function parseEbur128IntegratedLufs(ebur128Stderr) {
  const matches = [...String(ebur128Stderr || '').matchAll(/I:\s*([-\d.]+)\s*LUFS/g)];
  if (matches.length === 0) return null;
  const val = Number.parseFloat(matches[matches.length - 1][1]);
  return Number.isFinite(val) ? val : null;
}

export function validateRenderedMp4Probe(
  probeData,
  { expectAudio = false, integratedLufs = null } = {}
) {
  const errors = [];
  const streams = Array.isArray(probeData?.streams) ? probeData.streams : [];
  const videoStream = streams.find((s) => s.codec_type === 'video');
  const audioStream = streams.find((s) => s.codec_type === 'audio');

  if (!videoStream) {
    errors.push('El MP4 no contiene stream de video.');
    return errors;
  }

  if (videoStream.codec_name !== 'h264') {
    errors.push(`Codec de video inválido: "${videoStream.codec_name}" (se requiere h264).`);
  }
  if (String(videoStream.profile || '').toLowerCase() !== 'high') {
    errors.push(`Perfil H.264 inválido: "${videoStream.profile}" (se requiere High).`);
  }
  if (Number(videoStream.level) !== 41) {
    errors.push(`Nivel H.264 inválido: "${videoStream.level}" (se requiere 41 / 4.1).`);
  }
  if (Number(videoStream.width) !== 1080 || Number(videoStream.height) !== 1920) {
    errors.push(
      `Resolución inválida: ${videoStream.width}x${videoStream.height} (se requiere 1080x1920).`
    );
  }
  if (videoStream.pix_fmt !== 'yuv420p') {
    errors.push(`pix_fmt inválido: "${videoStream.pix_fmt}" (se requiere yuv420p).`);
  }
  if (videoStream.color_range !== 'tv') {
    errors.push(`color_range inválido: "${videoStream.color_range}" (se requiere tv).`);
  }
  if (
    videoStream.color_space !== 'bt709' ||
    videoStream.color_primaries !== 'bt709' ||
    videoStream.color_transfer !== 'bt709'
  ) {
    errors.push(
      `Espacio de color inválido: space=${videoStream.color_space} primaries=${videoStream.color_primaries} trc=${videoStream.color_transfer} (se requiere bt709).`
    );
  }
  if (videoStream.r_frame_rate !== '30/1') {
    errors.push(`Frame rate inválido: "${videoStream.r_frame_rate}" (se requiere 30/1 CFR).`);
  }

  if (expectAudio) {
    if (!audioStream) {
      errors.push('Se esperaba pista de audio AAC 48 kHz estéreo, pero no existe stream de audio.');
    } else {
      if (audioStream.codec_name !== 'aac') {
        errors.push(`Codec de audio inválido: "${audioStream.codec_name}" (se requiere aac).`);
      }
      if (Number(audioStream.sample_rate) !== 48000) {
        errors.push(
          `Sample rate de audio inválido: "${audioStream.sample_rate}" (se requiere 48000 Hz).`
        );
      }
      if (Number(audioStream.channels) !== 2) {
        errors.push(`Canales de audio inválidos: "${audioStream.channels}" (se requiere 2 / estéreo).`);
      }
    }
    if (integratedLufs != null && (integratedLufs < -17.5 || integratedLufs > -10.5)) {
      errors.push(
        `Loudness integrado fuera de rango (-14 LUFS objetivo): ${integratedLufs} LUFS.`
      );
    }
  } else if (audioStream) {
    errors.push(
      'Modo broll_only / MUTE_100_PERCENT requiere 0 streams de audio (-an), pero se detectó pista de audio.'
    );
  }

  return errors;
}

export function verifyMetaSafeMp4(mp4Path, { expectAudio = false } = {}) {
  const probeRes = spawnSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', mp4Path],
    { encoding: 'utf8', windowsHide: true }
  );
  if (probeRes.status !== 0) {
    throw new Error(`ffprobe post-render falló para "${mp4Path}": ${probeRes.stderr}`);
  }
  const probe = JSON.parse(probeRes.stdout || '{}');
  const streams = Array.isArray(probe.streams) ? probe.streams : [];
  const hasAudio = streams.some((s) => s.codec_type === 'audio');

  let integratedLufs = null;
  if (hasAudio) {
    const eburRes = spawnSync(
      'ffmpeg',
      ['-i', mp4Path, '-filter_complex', 'ebur128', '-f', 'null', '-'],
      { encoding: 'utf8', windowsHide: true }
    );
    integratedLufs = parseEbur128IntegratedLufs(eburRes.stderr);
  }

  const errors = validateRenderedMp4Probe(probe, { expectAudio, integratedLufs });
  return {
    ok: errors.length === 0,
    errors,
    hasAudio,
    integratedLufs,
    probe,
  };
}

export function generateContactSheetPng(
  mp4Path,
  outPngPath,
  { durationSec = null, cols = 3, rows = 2 } = {}
) {
  const totalCells = Math.max(2, cols * rows);
  const dur = Math.max(1, Number(durationSec) || probeDurationSec(mp4Path) || 6);
  const sampleFps = (totalCells / dur).toFixed(4);

  fs.mkdirSync(path.dirname(outPngPath), { recursive: true });
  const vf = [
    `fps=${sampleFps}`,
    'scale=360:640:force_original_aspect_ratio=decrease',
    'pad=360:640:(ow-iw)/2:(oh-ih)/2:color=#0B2538',
    `tile=${cols}x${rows}:padding=8:margin=8:color=#0B2538`,
  ].join(',');

  const res = spawnSync(
    'ffmpeg',
    ['-y', '-i', mp4Path, '-vf', vf, '-frames:v', '1', outPngPath],
    { encoding: 'utf8', windowsHide: true }
  );
  if (res.status !== 0 || !fs.existsSync(outPngPath)) {
    throw new Error(`ffmpeg falló al generar contact sheet PNG:\n${res.stderr}`);
  }
  return outPngPath;
}

function startLocalMediaServer(fileRegistry) {
  const server = http.createServer((req, res) => {
    const cleanPath = (req.url || '').split('?')[0];
    const filePath = fileRegistry.get(cleanPath);
    if (!filePath || !fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const stat = fs.statSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_MAP[ext] || 'application/octet-stream';
    const range = req.headers.range;

    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      const start = match ? Number.parseInt(match[1], 10) : 0;
      const end =
        match && match[2] ? Number.parseInt(match[2], 10) : stat.size - 1;
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Accept-Ranges': 'bytes',
      'Content-Length': stat.size,
      'Content-Type': contentType,
    });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, port: address.port });
    });
  });
}

async function importRemotionPackage(pkgName) {
  const bases = [LOCAL_NODE_MODULES, SHARED_NODE_MODULES];
  for (const baseDir of bases) {
    const pkgJsonPath = path.join(baseDir, pkgName, 'package.json');
    if (!fs.existsSync(pkgJsonPath)) continue;
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    const entryRel =
      pkg.exports?.['.']?.import ||
      pkg.exports?.['.']?.default ||
      pkg.module ||
      pkg.main ||
      'index.js';
    const entryAbs = path.join(baseDir, pkgName, entryRel);
    return import(pathToFileURL(entryAbs).href);
  }
  return import(pkgName);
}

function printHelp() {
  console.log(`Perez Tours & Transfers — render-reel.mjs

Uso:
  node content-studio/scripts/render-reel.mjs [opciones]

Opciones:
  --composition <id>           ID de composición (PerezToursReel916 | PerezToursReelV3)
  --props <ruta>               Ruta al JSON de propiedades
  --date <YYYY-MM-DD>          Subcarpeta en content-studio/exports/ (por defecto hoy)
  --out-dir <ruta>             Carpeta de salida personalizada
  --name <slug>                Nombre base del MP4 (por defecto "perez-tours-reel")
  --cover-name <file>          Nombre de la portada PNG
  --contact-sheet-name <file>  Nombre del contact sheet PNG
  --validate-only              Valida el JSON contra BRAND_RULES sin renderizar
  --help, -h                   Muestra esta ayuda`);
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const brandRules = loadJson(BRAND_RULES_PATH, 'brand-rules.json');
  const rawProps = loadJson(opts.propsPath, 'reel-props.json');

  const validationErrors = validateReelProps(rawProps, brandRules);
  if (validationErrors.length > 0) {
    console.error('Validación de marca Perez Tours & Transfers RECHAZADA:');
    for (const err of validationErrors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log('Validación de marca aprobada (BRAND_RULES Perez Tours & Transfers).');

  if (opts.validateOnly) {
    return;
  }

  const propsDir = path.dirname(opts.propsPath);
  const localVideoPath = resolveLocalFile(rawProps.videoSrc, propsDir);
  const localPosterPath = resolveLocalFile(rawProps.posterSrc, propsDir);
  const localAudioPath = resolveLocalFile(rawProps.audioSrc, propsDir);
  const localVoicePath = resolveLocalFile(rawProps.voiceSrc, propsDir);

  const sourceDurationSec = localVideoPath ? probeDurationSec(localVideoPath) : 0;
  const voiceDurationSec = localVoicePath ? probeDurationSec(localVoicePath) : 0;
  const endCardDurationSec =
    typeof rawProps.endCardDurationSec === 'number' && rawProps.endCardDurationSec > 0
      ? rawProps.endCardDurationSec
      : 2.8;
  const targetDurationSec = computeExactReelDurationSec({
    explicitDurationSec: rawProps.durationSec,
    sourceDurationSec,
    voiceDurationSec,
    endCardDurationSec,
    fps: 30,
  });

  fs.mkdirSync(opts.outDir, { recursive: true });
  const finalMp4Path = path.join(opts.outDir, `${opts.name}.mp4`);
  const coverPngPath = path.join(opts.outDir, opts.coverName);
  const contactSheetPngPath = path.join(opts.outDir, opts.contactSheetName);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prz-reel-'));
  const fileRegistry = new Map();
  let mediaServer = null;

  try {
    const { server, port } = await startLocalMediaServer(fileRegistry);
    mediaServer = server;

    const registerAsset = (localPath, routeName) => {
      if (!localPath) return null;
      const route = `/${routeName}${path.extname(localPath)}`;
      fileRegistry.set(route, localPath);
      return `http://127.0.0.1:${port}${route}`;
    };

    const isBrollSilent = rawProps.videoMode === 'broll_only' && !localVoicePath && !localAudioPath;
    const hasAudioToMix = !isBrollSilent && Boolean(localAudioPath || localVoicePath);
    let mixedWavPath = null;

    if (hasAudioToMix) {
      if (rawProps.skipLoudnorm && localVoicePath && !localAudioPath) {
        mixedWavPath = localVoicePath;
      } else {
        mixedWavPath = path.join(tmpDir, 'mixed-14lufs.wav');
        mixAudioTo14Lufs({
          audioPath: localAudioPath,
          voicePath: localVoicePath,
          voiceVolume: rawProps.voiceVolume ?? 1,
          durationSec: targetDurationSec,
          endCardDurationSec,
          outWavPath: mixedWavPath,
        });
      }
    }

    const localLogoPath = resolveLocalFile(rawProps.logoSrc, propsDir);
    const resolvedScenes = Array.isArray(rawProps.scenes)
      ? rawProps.scenes.map((scene, idx) => {
          const localScenePath = resolveLocalFile(scene?.src, propsDir);
          return localScenePath
            ? { ...scene, src: registerAsset(localScenePath, `scene-${idx}`) }
            : scene;
        })
      : rawProps.scenes;

    const inputProps = {
      ...rawProps,
      videoSrc: registerAsset(localVideoPath, 'video') || '',
      posterSrc: registerAsset(localPosterPath, 'poster') || '',
      logoSrc: localLogoPath ? registerAsset(localLogoPath, 'logo') : (rawProps.logoSrc ?? ''),
      ...(Array.isArray(resolvedScenes) ? { scenes: resolvedScenes } : {}),
      durationSec: targetDurationSec,
      totalFrames: rawProps.totalFrames ?? Math.round(targetDurationSec * 30),
      endCardDurationSec,
      renderMode: 'reel',
    };

    console.log(`Empaquetando composición ${opts.composition} con Remotion...`);
    const { bundle } = await importRemotionPackage('@remotion/bundler');
    const { selectComposition, renderMedia, renderStill } =
      await importRemotionPackage('@remotion/renderer');

    const moduleDirs = [LOCAL_NODE_MODULES];
    if (fs.existsSync(SHARED_NODE_MODULES)) moduleDirs.push(SHARED_NODE_MODULES);

    const serveUrl = await bundle({
      entryPoint: REMOTION_ENTRY,
      webpackOverride: (config) => ({
        ...config,
        resolve: {
          ...config.resolve,
          modules: [...moduleDirs, ...(config.resolve?.modules ?? ['node_modules'])],
        },
      }),
    });

    const reelComposition = await selectComposition({
      serveUrl,
      id: opts.composition,
      inputProps,
    });

    const rawRemotionMp4Path = path.join(tmpDir, `${opts.name}-remotion-raw.mp4`);

    console.log(
      `Renderizando ${opts.composition} (${reelComposition.width}x${reelComposition.height}, ${reelComposition.durationInFrames} frames @ ${reelComposition.fps}fps)...`
    );
    await renderMedia({
      composition: reelComposition,
      serveUrl,
      codec: 'h264',
      outputLocation: rawRemotionMp4Path,
      inputProps,
      overwrite: true,
    });

    console.log(
      hasAudioToMix
        ? 'Normalizando MP4 Meta-safe (1080x1920 yuv420p TV BT.709 High@4.1 30fps CFR + AAC 48kHz -14 LUFS)...'
        : 'Normalizando MP4 Meta-safe (1080x1920 yuv420p TV BT.709 High@4.1 30fps CFR + -an MUTE 100%)...'
    );
    normalizeFinalMp4ForMeta({
      videoPath: rawRemotionMp4Path,
      wavPath: hasAudioToMix ? mixedWavPath : null,
      finalMp4Path,
    });

    const verification = verifyMetaSafeMp4(finalMp4Path, {
      expectAudio: hasAudioToMix,
    });
    if (!verification.ok) {
      throw new Error(
        `Verificación post-render Meta-safe falló:\n  - ${verification.errors.join('\n  - ')}`
      );
    }
    console.log(
      `Verificación post-render OK (ffprobe + ebur128: ${verification.hasAudio ? `${verification.integratedLufs} LUFS` : 'MUTE 100% -an'}).`
    );

    const coverProps = {
      ...inputProps,
      renderMode: 'cover',
    };
    const coverComposition = await selectComposition({
      serveUrl,
      id: opts.composition,
      inputProps: coverProps,
    });
    const coverFrame = Math.min(
      Math.max(0, coverComposition.durationInFrames - 1),
      Math.round((rawProps.coverSec ?? 1.5) * coverComposition.fps)
    );

    await renderStill({
      composition: coverComposition,
      serveUrl,
      output: coverPngPath,
      frame: coverFrame,
      imageFormat: 'png',
      inputProps: coverProps,
      overwrite: true,
    });

    generateContactSheetPng(finalMp4Path, contactSheetPngPath, {
      durationSec: targetDurationSec,
    });

    console.log('\nRenderizado completado:');
    console.log(`- Video MP4: ${finalMp4Path}`);
    console.log(`- Portada PNG: ${coverPngPath}`);
    console.log(`- Contact Sheet PNG: ${contactSheetPngPath}`);
  } finally {
    if (mediaServer) {
      await new Promise((resolve) => mediaServer.close(resolve));
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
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
