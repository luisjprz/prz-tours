import crypto from 'node:crypto';

export const RAW_FOLDER_ID = '1mxw3j634tkfr_UOyT-e-bLVs7AbN5TeM';
export const OUTPUT_FOLDER_ID = '1RheHSAp8Q0aJvfbs-v_b0jW6rxhbdI5k';
export const DRIVE_CRUDOS_FOLDER_ID = RAW_FOLDER_ID;
export const DRIVE_LISTO_PARA_MUSE_FOLDER_ID = OUTPUT_FOLDER_ID;

export const INTAKE_SUBFOLDER_NAME = '00_NUEVOS_POR_USAR';
export const OUTPUT_SUBFOLDER_NAME = '01_SALIDA_Y_CATALOGO';
export const CATALOG_MD_FILENAME = 'CATALOGO_CRUDOS.md';

export const KORTEX_PROJECT_NAME = 'Perez Tours & Transfer';
export const KORTEX_PROJECT_ID = '99f1b8a1-1fda-4b33-a62a-02e2aac1b0ee';
export const KORTEX_OUTBOX_PROJECT_ID = KORTEX_PROJECT_ID;

export const ELEVENLABS_VOICE_ID = 'ImcEJL2XLPEuXxA2j7Lt';
export const ELEVENLABS_VOICE_ID_ES = 'ImcEJL2XLPEuXxA2j7Lt';
export const ELEVENLABS_VOICE_ID_EN = 'iP95p4xoKVk53GoZ742B'; // Chris - Charming, Down-to-Earth (en-US)
export const ELEVENLABS_VOICE_BY_LANG = {
  es: ELEVENLABS_VOICE_ID_ES,
  en: ELEVENLABS_VOICE_ID_EN,
};
export const ELEVENLABS_VOICE_SETTINGS_BY_LANG = {
  es: {
    stability: 0.5,
    similarity_boost: 0.78,
    use_speaker_boost: true,
  },
  en: {
    stability: 0.62,
    similarity_boost: 0.75,
    style: 0.08,
    use_speaker_boost: true,
    speed: 0.94,
  },
};
export function getVoiceConfigForLanguage(lang = 'es') {
  const key = String(lang || 'es').toLowerCase().startsWith('en') ? 'en' : 'es';
  return {
    lang: key,
    voiceId: ELEVENLABS_VOICE_BY_LANG[key],
    voiceSettings: ELEVENLABS_VOICE_SETTINGS_BY_LANG[key],
  };
}
export const STUDIO_ASSIGNEE = 'Studio';
export const APPROVER_ASSIGNEE = 'Luis';
export const POST_RENDER_REVIEW = 'waiting_for (Luis) antes de publicar';
export const STUDIO_TASK_TYPE = 'studio_video_render';
export const VALID_VIDEO_MODES = ['broll_only', 'narrated_elevenlabs'];
export const REQUIRED_AUDIO_ORIGINAL = 'MUTE_100_PERCENT';

export const DEFAULT_END_CARD_URL = 'perez-tours.com/en/book';
export const DEFAULT_END_CARD_WHATSAPP = '+1 (809) 481 2250';

const DRIVE_FILE_ID_REGEX = /^[A-Za-z0-9_-]{10,120}$/;
const VISIBLE_HYPHEN_REGEX = /[-–—\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/;

const PARK_ACTIVITY_REGEX =
  /\b(?:waterfalls?|damajagua|ziplines?|zip\s+lines?|speedboats?|boats?|catamarans?|horses?|horseback|snorkeling|snorkel|cascadas?|charcos?|tirolesas?|canopy|lanchas?|botes?|catamar[aá]n(?:es)?|caballos?|cabalgatas?)\b/i;

const PARK_STAFF_ATTRIBUTION_REGEX =
  /\b(?:park\s+guides?|park\s+staff|specialized\s+(?:park\s+)?(?:staff|guides?|team|crew)|certified\s+(?:park\s+)?(?:guides?|staff|instructors?|crew)|official\s+park\s+guides?|park\s+instructors?|boat\s+crew|personal\s+especializado|personal\s+del\s+parque|gu[ií]as?\s+(?:especializados?|certificados?|oficiales?)?\s*del\s+parque|gu[ií]as?\s+certificados?|equipo\s+especializado|instructores?\s+del\s+parque|tripulaci[oó]n\s+especializada)\b/i;

const PEREZ_TOURS_LEADS_PARK_ACTIVITY_REGEXES = [
  /\bperez\s+tours(?:\s*(?:&|and)\s*transfers?)?\s+(?:personally\s+)?(?:leads?|guides?|operates?|drives?|captains?|instructs?|runs?)\s+(?:you\s+|guests?\s+|us\s+|the\s+|every\s+|each\s+|all\s+)?(?:through\s+|down\s+|on\s+|in\s+)?(?:the\s+)?(?:waterfalls?|damajagua|ziplines?|zip\s+lines?|speedboats?|boats?|catamarans?|horses?|horseback|snorkeling|snorkel)\b/i,
  /\bperez\s+tours(?:\s*(?:&|and)\s*transfers?)?\s+(?:lidera|gu[ií]a|opera|maneja|dirige|conduce)\s+(?:personalmente\s+)?(?:las?\s+|los?\s+|el\s+|cada\s+)?(?:saltos?\s+de\s+)?(?:cascadas?|charcos?|damajagua|tirolesas?|canopy|lanchas?|botes?|catamar[aá]n(?:es)?|caballos?|cabalgatas?|snorkel)\b/i,
];

const PICKUP_OR_MAIN_GUIDE_REGEX =
  /\b(?:pickups?|pick\s+up|picks?\s+you\s+up|picks?\s+up|transfers?|private\s+tour|private\s+excursions?|excursions?|main\s+guide|tour\s+guide|meets?\s+you|welcomes?\s+you|recogidas?|recoge(?:mos|n|r)?|te\s+espera|traslados?|gu[ií]a\s+principal|tours?\s+privados?|excursi[oó]n(?:es)?\s+privadas?)\b/i;

const PEREZ_TOURS_ATTRIBUTION_REGEX = /\bperez\s+tours(?:\s*(?:&|and)\s*transfers?)?\b/i;
const FORBIDDEN_PERSONAL_NAME_REGEX = /\bcarlos(?:\s+p[eé]rez)?\b/i;

const CRUISE_PORT_MENTION_REGEX =
  /\b(?:amber\s+cove|taino\s+bay|cruise\s+(?:port|ship|passengers?|guests?|pickup|pick\s+up|excursions?|terminal)|cruceros?|cruceristas?|puerto\s+de\s+cruceros?)\b/i;

const INSIDE_PORT_TERMINAL_REGEX =
  /\b(?:inside\s+(?:the\s+)?(?:port|terminal|cruise\s+terminal|cruise\s+center|amber\s+cove|taino\s+bay)|(?:at|on)\s+the\s+(?:pier|dock|gangway)|shipside|dentro\s+(?:de\s+la\s+terminal|del\s+puerto|de\s+amber\s+cove|de\s+taino\s+bay)|(?:interior|adentro)\s+(?:de\s+la\s+terminal|del\s+puerto)|en\s+el\s+muelle|al\s+pie\s+del\s+barco)\b/i;

const MAIN_FRONT_GATE_REGEX =
  /\b(?:main\s+front\s+gate|front\s+gate|port[oó]n\s+principal|puerta\s+principal\s+exterior|entrada\s+principal\s+exterior)\b/i;

const RESIDENTIAL_ADDRESS_REGEX =
  /\b(?:urbanizaci[oó]n\s+arco\s*iris|urb\.?\s*arco\s*iris|arcoiris)\b/i;

const HOMONYM_HANDLE_REGEX = /(?:^|[^a-zA-Z0-9_])@pereztours(?![a-zA-Z0-9_])/i;

export const BRAND_RULES = {
  zeroHyphenFields: [
    'OVERLAY_TEXT_1',
    'OVERLAY_TEXT_2',
    'OVERLAY_TEXT_3',
    'OVERLAY_CTA',
    'END_CARD_TITLE',
    'NARRATION_SCRIPT',
  ],
  ownerAndMainGuide: 'Perez Tours',
  brandAttribution: ['Perez Tours', 'Perez Tours & Transfer'],
  blockedPersonalName: 'Carlos Perez',
  cruisePorts: ['Amber Cove', 'Taino Bay'],
  requiredCruiseMeetingPoint: {
    en: 'main front gate',
    es: 'portón principal',
  },
  blockedResidentialAddress: 'Urbanización Arcoiris',
  blockedHomonymHandle: '@pereztours',
};

export function classifyOrientation(width, height) {
  const w = Number(width);
  const h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    return 'desconocida';
  }
  if (h > w) return 'vertical';
  if (w > h) return 'horizontal';
  return 'cuadrado';
}

function parseFrameRate(rateStr) {
  if (!rateStr || typeof rateStr !== 'string') return null;
  const trimmed = rateStr.trim();
  if (trimmed === '0/0') return null;
  if (trimmed.includes('/')) {
    const [numStr, denStr] = trimmed.split('/');
    const num = Number(numStr);
    const den = Number(denStr);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    return Number((num / den).toFixed(2));
  }
  const val = Number(trimmed);
  return Number.isFinite(val) && val > 0 ? Number(val.toFixed(2)) : null;
}

function extractRotation(videoStream) {
  const tagRot = Number(videoStream?.tags?.rotate);
  if (Number.isFinite(tagRot) && tagRot !== 0) return Math.abs(tagRot) % 360;
  const sideData = Array.isArray(videoStream?.side_data_list)
    ? videoStream.side_data_list
    : [];
  for (const item of sideData) {
    const rot = Number(item?.rotation);
    if (Number.isFinite(rot) && rot !== 0) return Math.abs(rot) % 360;
  }
  return 0;
}

export function parseFfprobeMediaInfo(ffprobeOutput, mimeType = '') {
  const data =
    typeof ffprobeOutput === 'string'
      ? JSON.parse(ffprobeOutput || '{}')
      : ffprobeOutput || {};

  const streams = Array.isArray(data.streams) ? data.streams : [];
  const videoStream =
    streams.find((s) => s.codec_type === 'video' && s.disposition?.attached_pic !== 1) ||
    streams.find((s) => s.codec_type === 'video') ||
    null;
  const hasAudio = streams.some((s) => s.codec_type === 'audio');

  const isVideoMime = String(mimeType || '').toLowerCase().startsWith('video/');
  const isImageMime = String(mimeType || '').toLowerCase().startsWith('image/');
  const rawDuration = Number(data?.format?.duration ?? videoStream?.duration);
  const fps = parseFrameRate(videoStream?.r_frame_rate || videoStream?.avg_frame_rate);

  let width = Number(videoStream?.width) || null;
  let height = Number(videoStream?.height) || null;
  const rotation = extractRotation(videoStream);
  if (width && height && (rotation === 90 || rotation === 270)) {
    [width, height] = [height, width];
  }

  let mediaType = 'archivo';
  if (isVideoMime || (!isImageMime && Number.isFinite(rawDuration) && rawDuration > 0.2 && fps && fps > 1)) {
    mediaType = 'video';
  } else if (isImageMime || videoStream) {
    mediaType = 'foto';
  }

  const durationSec =
    mediaType === 'video' && Number.isFinite(rawDuration) && rawDuration > 0
      ? Number(rawDuration.toFixed(2))
      : null;

  return {
    mediaType,
    durationSec,
    width,
    height,
    resolution: width && height ? `${width}x${height}` : null,
    orientation: classifyOrientation(width, height),
    fps: mediaType === 'video' ? fps : null,
    hasAudio: mediaType === 'video' ? hasAudio : false,
  };
}

export function createEmptyCatalog({
  sourceFolderId = RAW_FOLDER_ID,
  intakeFolderName = INTAKE_SUBFOLDER_NAME,
  intakeFolderId = RAW_FOLDER_ID,
  updatedAt = new Date().toISOString(),
} = {}) {
  return {
    version: '1.0.0',
    sourceFolderId,
    intakeFolderName,
    intakeFolderId,
    updatedAt,
    entries: [],
  };
}

export function normalizeRawCatalog(rawCatalog, options = {}) {
  if (Array.isArray(rawCatalog)) {
    return {
      ...createEmptyCatalog(options),
      entries: rawCatalog.map((e) => ({ ...e })),
    };
  }
  if (rawCatalog && Array.isArray(rawCatalog.entries)) {
    return {
      ...createEmptyCatalog(options),
      ...rawCatalog,
      intakeFolderId: options.intakeFolderId ?? rawCatalog.intakeFolderId ?? RAW_FOLDER_ID,
      entries: rawCatalog.entries.map((e) => ({ ...e })),
    };
  }
  return createEmptyCatalog(options);
}

export function mergeCatalogEntries(
  existingCatalog,
  newEntries,
  { intakeFolderId = RAW_FOLDER_ID, nowIso = new Date().toISOString() } = {}
) {
  const base = normalizeRawCatalog(existingCatalog, {
    intakeFolderId,
    updatedAt: nowIso,
  });

  const byId = new Map(base.entries.map((entry) => [entry.id, entry]));
  let addedCount = 0;

  for (const rawEntry of newEntries || []) {
    if (!rawEntry || !rawEntry.id) continue;
    if (byId.has(rawEntry.id)) {
      const prev = byId.get(rawEntry.id);
      byId.set(rawEntry.id, {
        ...prev,
        name: rawEntry.name || prev.name,
        mimeType: rawEntry.mimeType || prev.mimeType,
        size: rawEntry.size ?? prev.size,
        modifiedTime: rawEntry.modifiedTime || prev.modifiedTime,
        durationSec: rawEntry.durationSec ?? prev.durationSec,
        width: rawEntry.width ?? prev.width,
        height: rawEntry.height ?? prev.height,
        resolution: rawEntry.resolution ?? prev.resolution,
        orientation: rawEntry.orientation ?? prev.orientation,
        fps: rawEntry.fps ?? prev.fps,
        hasAudio: rawEntry.hasAudio ?? prev.hasAudio,
        status: prev.status === 'usado' ? 'usado' : prev.status || 'disponible',
      });
      continue;
    }

    byId.set(rawEntry.id, {
      ...rawEntry,
      status: rawEntry.status === 'usado' ? 'usado' : 'disponible',
      indexedAt: rawEntry.indexedAt || nowIso,
    });
    addedCount += 1;
  }

  const entries = [...byId.values()].sort((a, b) =>
    String(b.modifiedTime || b.indexedAt || '').localeCompare(
      String(a.modifiedTime || a.indexedAt || '')
    )
  );

  return {
    catalog: {
      ...base,
      updatedAt: nowIso,
      entries,
    },
    addedCount,
  };
}

export function markCatalogFilesUsed(
  catalog,
  fileIds,
  { taskId = null, outputName = null, usedAt = new Date().toISOString() } = {}
) {
  const base = normalizeRawCatalog(catalog, { updatedAt: usedAt });

  const idSet = new Set(
    (fileIds || []).map((id) => String(id || '').trim()).filter(Boolean)
  );
  const seen = new Set();

  const updatedEntries = base.entries.map((entry) => {
    if (!idSet.has(entry.id)) return entry;
    seen.add(entry.id);
    return {
      ...entry,
      status: 'usado',
      usedAt,
      usedByTaskId: taskId || entry.usedByTaskId || null,
      usedInOutput: outputName || entry.usedInOutput || null,
    };
  });

  for (const id of idSet) {
    if (seen.has(id)) continue;
    updatedEntries.push({
      id,
      name: `(no catalogado previamente: ${id})`,
      mediaType: 'video',
      mimeType: 'video/mp4',
      size: null,
      durationSec: null,
      width: null,
      height: null,
      resolution: null,
      orientation: 'desconocida',
      fps: null,
      status: 'usado',
      indexedAt: usedAt,
      usedAt,
      usedByTaskId: taskId || null,
      usedInOutput: outputName || null,
    });
  }

  return {
    ...base,
    updatedAt: usedAt,
    entries: updatedEntries,
  };
}

function escapeMdCell(value) {
  return String(value ?? 'N/A').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim() || 'N/A';
}

function formatEntryRow(entry) {
  const dur = entry.durationSec != null ? `${entry.durationSec}s` : 'N/A';
  const fps = entry.fps != null ? `${entry.fps}` : 'N/A';
  const note =
    entry.status === 'usado'
      ? [entry.usedInOutput, entry.usedAt ? entry.usedAt.slice(0, 10) : null]
          .filter(Boolean)
          .join(' · ') || 'Usado'
      : 'Listo para guion';

  return `| \`${escapeMdCell(entry.id)}\` | ${escapeMdCell(entry.name)} | ${escapeMdCell(entry.mediaType)} | ${dur} | ${escapeMdCell(entry.resolution)} | ${escapeMdCell(entry.orientation)} | ${fps} | \`${escapeMdCell(entry.status)}\` | ${escapeMdCell(note)} |`;
}

export function renderCatalogMarkdown(rawCatalog) {
  const catalog = normalizeRawCatalog(rawCatalog);
  const entries = catalog.entries;
  const available = entries.filter((e) => e.status !== 'usado');
  const used = entries.filter((e) => e.status === 'usado');

  const lines = [
    '# Catálogo de Crudos · Perez Tours & Transfers',
    '',
    `> Actualizado: \`${catalog.updatedAt || new Date().toISOString()}\`  `,
    `> Carpeta origen: \`Perez Tours Content Studio / ${catalog.intakeFolderName || INTAKE_SUBFOLDER_NAME}\` (ID: \`${catalog.intakeFolderId || RAW_FOLDER_ID}\`)  `,
    `> Carpeta salida: \`Perez Tours Content Studio / ${OUTPUT_SUBFOLDER_NAME}\` (ID: \`${OUTPUT_FOLDER_ID}\`)  `,
    `> Total indexados: **${entries.length}** (${available.length} disponibles · ${used.length} usados)`,
    '',
    '**Reglas obligatorias para guiones de Studio (Perez Tours & Transfers):**',
    '* Usa únicamente `Drive ID` con estado `disponible`.',
    '* Cero guiones visibles en `OVERLAY_TEXT_1..3`, `OVERLAY_CTA`, `END_CARD_TITLE` y `NARRATION_SCRIPT`.',
    '* Atribuye recogidas, traslados y guía principal a Perez Tours (prohibido mencionar a Carlos Perez por nombre), aclarando que el personal especializado de cada parque lidera cascadas, tirolesas, lanchas, caballos o snorkel.',
    '* Recogidas de cruceros siempre en el portón principal (`main front gate`) de Amber Cove y Taino Bay; nunca dentro de la terminal portuaria.',
    '* Nunca mencionar dirección residencial ni `@pereztours`.',
    '',
    '## Disponibles (`disponible`)',
    '',
  ];

  if (available.length === 0) {
    lines.push('_No hay crudos nuevos pendientes en `00_NUEVOS_POR_USAR`._', '');
  } else {
    lines.push(
      '| Drive ID | Archivo | Tipo | Duración | Resolución | Orientación | FPS | Estado | Nota / Uso |',
      '| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
      ...available.map(formatEntryRow),
      ''
    );
  }

  lines.push('## Usados (`usado`)', '');
  if (used.length === 0) {
    lines.push('_Aún no se han consumido crudos desde este catálogo._', '');
  } else {
    lines.push(
      '| Drive ID | Archivo | Tipo | Duración | Resolución | Orientación | FPS | Estado | Nota / Uso |',
      '| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
      ...used.map(formatEntryRow),
      ''
    );
  }

  return lines.join('\n');
}

function splitRawFileIds(value) {
  return String(value || '')
    .split(/[\s,;]+/)
    .map((s) => s.trim().replace(/^["'`[\]]+|["'`[\]]+$/g, ''))
    .filter(Boolean);
}

function parseLegacyOnScreenText(rawValue) {
  const cleaned = String(rawValue || '').trim();
  if (!cleaned) return [];
  return cleaned
    .split(/\s*\|\s*|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function sanitizeOutputSlug(name) {
  const slug = String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\.(mp4|png|jpg|jpeg)$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '');
  return slug || 'perez_tours_reel';
}

export function parseStudioTaskDescription(description) {
  const lines = String(description || '').replace(/\r\n/g, '\n').split('\n');
  const fields = {};
  const multiline = {};
  let activeKey = null;
  let blockMode = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed === 'NARRATION_SCRIPT_START' || trimmed === 'VOICEOVER_SCRIPT_START') {
      blockMode = trimmed.startsWith('NARRATION_') ? 'NARRATION_SCRIPT' : 'VOICEOVER_SCRIPT';
      multiline[blockMode] = [];
      activeKey = null;
      continue;
    }
    if (trimmed === 'NARRATION_SCRIPT_END' || trimmed === 'VOICEOVER_SCRIPT_END') {
      if (blockMode) {
        fields[blockMode] = (multiline[blockMode] || []).join('\n').trim();
      }
      blockMode = null;
      continue;
    }
    if (blockMode) {
      multiline[blockMode].push(rawLine);
      continue;
    }

    const kvMatch = /^([A-Z0-9_]+)\s*:\s*(.*)$/.exec(trimmed);
    if (kvMatch) {
      const key = kvMatch[1];
      const val = kvMatch[2].trim();
      fields[key] = val;
      activeKey = key;
      continue;
    }

    if ((activeKey === 'NARRATION_SCRIPT' || activeKey === 'VOICEOVER_SCRIPT') && trimmed) {
      fields[activeKey] = fields[activeKey] ? `${fields[activeKey]} ${trimmed}` : trimmed;
    } else if (activeKey === 'ON_SCREEN_TEXT' && trimmed) {
      fields.ON_SCREEN_TEXT = fields.ON_SCREEN_TEXT
        ? `${fields.ON_SCREEN_TEXT} | ${trimmed}`
        : trimmed;
    } else if (activeKey === 'RAW_FILE_IDS' && trimmed) {
      fields.RAW_FILE_IDS = fields.RAW_FILE_IDS
        ? `${fields.RAW_FILE_IDS}, ${trimmed}`
        : trimmed;
    }
  }

  const doNotSendWa = String(fields.DO_NOT_SEND_WA || '').trim().toLowerCase() === 'true';
  const legacyParts = parseLegacyOnScreenText(fields.ON_SCREEN_TEXT);

  const overlayText1 = String(fields.OVERLAY_TEXT_1 ?? legacyParts[0] ?? '').trim();
  const overlayText2 = String(fields.OVERLAY_TEXT_2 ?? legacyParts[1] ?? '').trim();
  const overlayText3 = String(fields.OVERLAY_TEXT_3 ?? legacyParts[2] ?? '').trim();
  const overlayTexts = [overlayText1, overlayText2, overlayText3].filter(Boolean);

  const overlayCta = String(fields.OVERLAY_CTA || '').trim();
  const endCardTitle = String(fields.END_CARD_TITLE || '').trim();
  const narrationScript = String(
    fields.NARRATION_SCRIPT ?? fields.VOICEOVER_SCRIPT ?? ''
  ).trim();
  const audioOriginal = String(fields.AUDIO_ORIGINAL || REQUIRED_AUDIO_ORIGINAL).trim();

  return {
    taskType: String(fields.TASK_TYPE || '').trim(),
    doNotSendWa,
    videoMode: String(fields.VIDEO_MODE || '').trim(),
    audioOriginal,
    rawFileIds: splitRawFileIds(fields.RAW_FILE_IDS),
    overlayText1,
    overlayText2,
    overlayText3,
    overlayTexts,
    overlayCta,
    endCardTitle,
    narrationScript,
    voiceoverScript: narrationScript,
    onScreenText: {
      raw: fields.ON_SCREEN_TEXT || overlayTexts.join(' | '),
      hookText: overlayText1,
      subText: [overlayText2, overlayText3].filter(Boolean).join(' · '),
    },
    outputName: sanitizeOutputSlug(fields.OUTPUT_NAME),
    rawOutputName: String(fields.OUTPUT_NAME || '').trim(),
    rawFields: fields,
  };
}

export function isEligibleStudioTask(taskDoc, { expectedUserId = null } = {}) {
  if (!taskDoc || typeof taskDoc !== 'object') return false;
  if (taskDoc.parentProjectId !== KORTEX_PROJECT_ID) return false;
  if (taskDoc.columnId !== 'next_action') return false;
  if (taskDoc.archived === true) return false;
  if (expectedUserId && taskDoc.userId !== expectedUserId) return false;
  if (String(taskDoc.assignee || '').trim().toLowerCase() !== STUDIO_ASSIGNEE.toLowerCase()) {
    return false;
  }
  const parsed = parseStudioTaskDescription(taskDoc.description);
  return parsed.taskType === STUDIO_TASK_TYPE;
}

export function validateBrandRules(spec) {
  const errors = [];
  if (!spec || typeof spec !== 'object') return errors;

  const copyFields = [
    ['OVERLAY_TEXT_1', spec.overlayText1],
    ['OVERLAY_TEXT_2', spec.overlayText2],
    ['OVERLAY_TEXT_3', spec.overlayText3],
    ['OVERLAY_CTA', spec.overlayCta],
    ['END_CARD_TITLE', spec.endCardTitle],
    ['NARRATION_SCRIPT', spec.narrationScript],
  ];

  for (const [fieldName, rawVal] of copyFields) {
    const val = String(rawVal || '').trim();
    if (!val) continue;

    if (VISIBLE_HYPHEN_REGEX.test(val)) {
      errors.push(
        `[${fieldName}] BRAND_RULES prohíbe guiones visibles (-, –, —) / visible hyphens are forbidden: "${val}"`
      );
    }
    if (RESIDENTIAL_ADDRESS_REGEX.test(val)) {
      errors.push(
        `[${fieldName}] BRAND_RULES bloquea menciones a la dirección residencial (Urbanización Arcoiris).`
      );
    }
    if (HOMONYM_HANDLE_REGEX.test(val)) {
      errors.push(
        `[${fieldName}] BRAND_RULES bloquea el usuario homónimo de Santo Domingo (@pereztours).`
      );
    }
    if (INSIDE_PORT_TERMINAL_REGEX.test(val)) {
      errors.push(
        `[${fieldName}] BRAND_RULES prohíbe prometer recogida dentro de la terminal portuaria; usa siempre main front gate / portón principal.`
      );
    }
    if (FORBIDDEN_PERSONAL_NAME_REGEX.test(val)) {
      errors.push(
        `[${fieldName}] BRAND_RULES prohíbe mencionar a Carlos Perez por nombre; usa siempre "Perez Tours" o "Perez Tours & Transfer".`
      );
    }
    for (const badBrandClaim of PEREZ_TOURS_LEADS_PARK_ACTIVITY_REGEXES) {
      if (badBrandClaim.test(val)) {
        errors.push(
          `[${fieldName}] BRAND_RULES: Perez Tours lidera recogidas, traslados y guía principal, pero el personal especializado de cada parque lidera cascadas, tirolesas, lanchas, caballos o snorkel.`
        );
        break;
      }
    }
  }

  const combinedCopy = copyFields
    .map(([, v]) => String(v || '').trim())
    .filter(Boolean)
    .join('\n');

  if (combinedCopy) {
    if (PARK_ACTIVITY_REGEX.test(combinedCopy) && !PARK_STAFF_ATTRIBUTION_REGEX.test(combinedCopy)) {
      errors.push(
        '[BRAND_RULES] Al mencionar cascadas, tirolesas, lanchas, caballos o snorkel, debes aclarar que el personal especializado de cada parque (certified/specialized park guides) lidera la actividad.'
      );
    }

    if (PICKUP_OR_MAIN_GUIDE_REGEX.test(combinedCopy) && !PEREZ_TOURS_ATTRIBUTION_REGEX.test(combinedCopy)) {
      errors.push(
        '[BRAND_RULES] Las recogidas, traslados y guía principal deben atribuirse a Perez Tours (o Perez Tours & Transfer).'
      );
    }

    if (CRUISE_PORT_MENTION_REGEX.test(combinedCopy) && !MAIN_FRONT_GATE_REGEX.test(combinedCopy)) {
      errors.push(
        '[BRAND_RULES] Las recogidas de cruceros en Amber Cove y Taino Bay deben especificar siempre el portón principal (main front gate).'
      );
    }
  }

  return errors;
}

export function validateStudioTaskSpec(spec) {
  const errors = [];
  if (!spec || typeof spec !== 'object') {
    return ['Especificación de tarea vacía o inválida.'];
  }
  if (spec.taskType !== STUDIO_TASK_TYPE) {
    errors.push(`TASK_TYPE inválido: se requiere "${STUDIO_TASK_TYPE}".`);
  }
  if (spec.doNotSendWa !== true) {
    errors.push('Falta "DO_NOT_SEND_WA: true" obligatorio para tareas de Studio.');
  }
  if (!VALID_VIDEO_MODES.includes(spec.videoMode)) {
    errors.push(
      `VIDEO_MODE inválido ("${spec.videoMode || ''}"). Valores permitidos: ${VALID_VIDEO_MODES.join(', ')}.`
    );
  }
  if (spec.audioOriginal !== REQUIRED_AUDIO_ORIGINAL) {
    errors.push(
      `AUDIO_ORIGINAL inválido ("${spec.audioOriginal || ''}"): se requiere "${REQUIRED_AUDIO_ORIGINAL}".`
    );
  }
  if (!Array.isArray(spec.rawFileIds) || spec.rawFileIds.length === 0) {
    errors.push('RAW_FILE_IDS debe incluir al menos 1 ID de Drive.');
  } else {
    const badIds = spec.rawFileIds.filter(
      (id) => !DRIVE_FILE_ID_REGEX.test(id) || id.startsWith('-')
    );
    if (badIds.length > 0) {
      errors.push(
        `RAW_FILE_IDS contiene IDs inválidos o potencialmente inseguros (anti-inyección): ${badIds.join(', ')}`
      );
    }
  }
  if (!spec.rawOutputName) {
    errors.push('OUTPUT_NAME es obligatorio.');
  }

  if (spec.videoMode === 'narrated_elevenlabs' && !spec.narrationScript) {
    errors.push(
      'NARRATION_SCRIPT (o VOICEOVER_SCRIPT) es obligatorio cuando VIDEO_MODE es "narrated_elevenlabs".'
    );
  }

  errors.push(...validateBrandRules(spec));
  return errors;
}

export function parseAndValidateStudioTask(description) {
  const spec = parseStudioTaskDescription(description);
  const errors = validateStudioTaskSpec(spec);
  return { spec, errors, ok: errors.length === 0 };
}

export function isKortexQuotaExhaustedError(err) {
  if (!err) return false;
  const code = err.code ?? err.status;
  if (code === 8 || code === 429) return true;
  const codeStr = String(code || '').toLowerCase();
  if (codeStr === 'resource-exhausted' || codeStr === 'resource_exhausted') return true;
  const msg = String(err.message || err || '');
  return /RESOURCE_EXHAUSTED|quota\s+exceeded|too\s+many\s+requests/i.test(msg);
}

export function computeQuotaBackoffMs(
  attempt = 1,
  { baseMs = 60_000, maxMs = 900_000 } = {}
) {
  const exp = Math.max(0, Number(attempt || 1) - 1);
  return Math.min(maxMs, baseMs * 2 ** exp);
}

export function buildKortexComment(
  text,
  { author = STUDIO_ASSIGNEE, nowMs = Date.now(), id = crypto.randomUUID() } = {}
) {
  return {
    id,
    author,
    text: String(text || '').trim(),
    createdAt: nowMs,
    createdAtISO: new Date(nowMs).toISOString(),
  };
}

export function buildClaimDoingUpdate(nowMs = Date.now()) {
  return {
    columnId: 'doing',
    state: 'doing',
    updatedAt: nowMs,
  };
}

export function buildApprovalUpdate({
  outputName,
  videoMode,
  videoUrl,
  coverUrl,
  contactSheetUrl = null,
  durationSec,
  lufs = -14,
  usedRawIds = [],
  nowMs = Date.now(),
}) {
  const audioLabel =
    videoMode === 'broll_only' ? 'MUTE 100% (-an)' : `${lufs} LUFS (AAC 48kHz stereo)`;
  const lines = [
    `[STUDIO LISTO PARA APROBACIÓN] ${outputName}`,
    `Proyecto: ${KORTEX_PROJECT_NAME} (${KORTEX_PROJECT_ID})`,
    `Modo: ${videoMode} | Audio: ${audioLabel} | Meta-safe: 1080x1920 yuv420p TV BT.709 High@4.1 30fps CFR +faststart`,
    `Duración: ${durationSec != null ? `${Number(durationSec).toFixed(2)}s` : 'N/A'}`,
    `Video MP4 (01_SALIDA_Y_CATALOGO): ${videoUrl}`,
    `Portada PNG (01_SALIDA_Y_CATALOGO): ${coverUrl}`,
    ...(contactSheetUrl
      ? [`Contact Sheet PNG (01_SALIDA_Y_CATALOGO): ${contactSheetUrl}`]
      : []),
    `Crudos marcados como "usado": ${usedRawIds.length > 0 ? usedRawIds.join(', ') : 'ninguno'}`,
    '',
    `Compuerta obligatoria: ${POST_RENDER_REVIEW} (DO_NOT_SEND_WA: true).`,
  ];

  return {
    update: {
      columnId: 'waiting_for',
      state: 'waiting_for',
      assignee: APPROVER_ASSIGNEE,
      updatedAt: nowMs,
    },
    comment: buildKortexComment(lines.join('\n'), { nowMs }),
  };
}

export function buildErrorUpdate({
  errorMessage,
  step = 'execution',
  nowMs = Date.now(),
}) {
  const text = [
    `[STUDIO ERROR · REVISIÓN MANUAL] Paso: ${step}`,
    `Detalle: ${String(errorMessage || 'Error desconocido').slice(0, 1800)}`,
    '',
    `La tarea se mueve a waiting_for asignada a ${APPROVER_ASSIGNEE} para revisión manual.`,
  ].join('\n');

  return {
    update: {
      columnId: 'waiting_for',
      state: 'waiting_for',
      assignee: APPROVER_ASSIGNEE,
      updatedAt: nowMs,
    },
    comment: buildKortexComment(text, { nowMs }),
  };
}
