import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  buildMetaNormalizeFfmpegArgs,
  generateContactSheetPng,
  parseEbur128IntegratedLufs,
  validateRenderedMp4Probe,
  verifyMetaSafeMp4,
} from '../content-studio/scripts/render-reel.mjs';
import {
  APPROVER_ASSIGNEE,
  ELEVENLABS_VOICE_ID,
  KORTEX_PROJECT_ID,
  KORTEX_PROJECT_NAME,
  OUTPUT_FOLDER_ID,
  RAW_FOLDER_ID,
  STUDIO_ASSIGNEE,
  buildApprovalUpdate,
  buildClaimDoingUpdate,
  buildErrorUpdate,
  classifyOrientation,
  computeQuotaBackoffMs,
  isEligibleStudioTask,
  isKortexQuotaExhaustedError,
  markCatalogFilesUsed,
  mergeCatalogEntries,
  normalizeRawCatalog,
  parseAndValidateStudioTask,
  parseFfprobeMediaInfo,
  renderCatalogMarkdown,
  sanitizeOutputSlug,
} from '../scripts/content-studio-core.mjs';

function makeValidEnglishTaskDescription(overrides = {}) {
  const fields = {
    TASK_TYPE: 'studio_video_render',
    DO_NOT_SEND_WA: 'true',
    VIDEO_MODE: 'narrated_elevenlabs',
    AUDIO_ORIGINAL: 'MUTE_100_PERCENT',
    RAW_FILE_IDS: '1AbCdEfGhIjKlMnOpQrStUvWxYz012345, 1ZyXwVuTsRqPoNmLkJiHgFeDcBa987654',
    OVERLAY_TEXT_1: 'Private Puerto Plata excursions with Perez Tours',
    OVERLAY_TEXT_2: 'Pickup right at the main front gate of Amber Cove and Taino Bay',
    OVERLAY_TEXT_3: 'Certified park guides lead every Damajagua waterfall jump',
    OVERLAY_CTA: 'Book your private tour online today',
    END_CARD_TITLE: 'Explore Puerto Plata With Perez Tours',
    NARRATION_SCRIPT:
      'Perez Tours welcomes you right at the main front gate of Amber Cove and Taino Bay for your private transfer across Puerto Plata, while certified park guides lead every waterfall jump and zipline run safely.',
    OUTPUT_NAME: 'damajagua_amber_cove_reel',
    ...overrides,
  };

  const lines = [];
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined || v === null) continue;
    if (k === 'NARRATION_SCRIPT' && String(v).includes('\n')) {
      lines.push('NARRATION_SCRIPT_START', String(v), 'NARRATION_SCRIPT_END');
    } else {
      lines.push(`${k}: ${v}`);
    }
  }
  return lines.join('\n');
}

function makeValidSpanishTaskDescription(overrides = {}) {
  return makeValidEnglishTaskDescription({
    OVERLAY_TEXT_1: 'Tours privados en Puerto Plata con Perez Tours',
    OVERLAY_TEXT_2: 'Recogida puntual en el portón principal de Amber Cove y Taino Bay',
    OVERLAY_TEXT_3: 'El personal especializado de cada parque lidera cascadas y snorkel',
    OVERLAY_CTA: 'Reserva tu traslado privado hoy mismo',
    END_CARD_TITLE: 'Viaja Seguro Con Perez Tours',
    NARRATION_SCRIPT:
      'Perez Tours te recoge puntualmente en el portón principal de Amber Cove y Taino Bay para tu traslado privado en Puerto Plata, mientras el personal especializado de cada parque lidera las actividades de cascadas, tirolesas, lanchas, caballos y snorkel.',
    OUTPUT_NAME: 'tour_puerto_plata_es',
    ...overrides,
  });
}

test('exposes exact Perez Tours Content Studio configuration constants', () => {
  assert.equal(RAW_FOLDER_ID, '1mxw3j634tkfr_UOyT-e-bLVs7AbN5TeM');
  assert.equal(OUTPUT_FOLDER_ID, '1RheHSAp8Q0aJvfbs-v_b0jW6rxhbdI5k');
  assert.equal(KORTEX_PROJECT_NAME, 'Perez Tours & Transfer');
  assert.equal(KORTEX_PROJECT_ID, '99f1b8a1-1fda-4b33-a62a-02e2aac1b0ee');
  assert.equal(ELEVENLABS_VOICE_ID, 'ImcEJL2XLPEuXxA2j7Lt');
  assert.equal(STUDIO_ASSIGNEE, 'Studio');
  assert.equal(APPROVER_ASSIGNEE, 'Luis');
});

test('isEligibleStudioTask enforces Kortex project, next_action, Studio assignee, and studio_video_render', () => {
  const description = makeValidEnglishTaskDescription();
  const baseTask = {
    id: 'task-prz-1',
    parentProjectId: '99f1b8a1-1fda-4b33-a62a-02e2aac1b0ee',
    columnId: 'next_action',
    assignee: 'Studio',
    archived: false,
    userId: 'uid-luis',
    description,
  };

  assert.equal(isEligibleStudioTask(baseTask, { expectedUserId: 'uid-luis' }), true);
  assert.equal(
    isEligibleStudioTask({ ...baseTask, parentProjectId: '5249cbe1-af5f-4ba7-9d3a-1c247e602a81' }, { expectedUserId: 'uid-luis' }),
    false
  );
  assert.equal(isEligibleStudioTask({ ...baseTask, columnId: 'waiting_for' }, { expectedUserId: 'uid-luis' }), false);
  assert.equal(isEligibleStudioTask({ ...baseTask, assignee: 'Muse' }, { expectedUserId: 'uid-luis' }), false);
  assert.equal(isEligibleStudioTask({ ...baseTask, archived: true }, { expectedUserId: 'uid-luis' }), false);
  assert.equal(isEligibleStudioTask({ ...baseTask, userId: 'other-user' }, { expectedUserId: 'uid-luis' }), false);
  assert.equal(
    isEligibleStudioTask(
      { ...baseTask, description: makeValidEnglishTaskDescription({ TASK_TYPE: 'whatsapp_broadcast' }) },
      { expectedUserId: 'uid-luis' }
    ),
    false
  );
});

test('parseAndValidateStudioTask accepts clean EN and ES tasks and enforces anti-injection guards', () => {
  const enResult = parseAndValidateStudioTask(makeValidEnglishTaskDescription());
  assert.deepEqual(enResult.errors, []);
  assert.equal(enResult.spec.doNotSendWa, true);
  assert.equal(enResult.spec.audioOriginal, 'MUTE_100_PERCENT');
  assert.equal(enResult.spec.overlayTexts.length, 3);
  assert.equal(enResult.spec.endCardTitle, 'Explore Puerto Plata With Perez Tours');

  const esResult = parseAndValidateStudioTask(
    makeValidSpanishTaskDescription({
      NARRATION_SCRIPT:
        'Perez Tours te espera en el portón principal de Taino Bay.\nEl personal especializado del parque lidera cada recorrido en lancha y snorkel.',
    })
  );
  assert.deepEqual(esResult.errors, []);
  assert.match(esResult.spec.narrationScript, /portón principal/);

  const injected = parseAndValidateStudioTask(
    makeValidEnglishTaskDescription({
      DO_NOT_SEND_WA: 'false',
      AUDIO_ORIGINAL: 'KEEP_ORIGINAL',
      RAW_FILE_IDS: '../../etc/passwd, --flag-inject, $(whoami)',
    })
  );
  const joined = injected.errors.join(' | ');
  assert.match(joined, /DO_NOT_SEND_WA/);
  assert.match(joined, /MUTE_100_PERCENT/);
  assert.match(joined, /RAW_FILE_IDS/);
});

test('BRAND_RULES rejects visible hyphens (-, –, —) in OVERLAY_TEXT_1..3, OVERLAY_CTA, END_CARD_TITLE, and NARRATION_SCRIPT', () => {
  const cases = [
    ['OVERLAY_TEXT_1', 'Private door-to-door transfers with Perez Tours'],
    ['OVERLAY_TEXT_2', 'Amber Cove – main front gate pickup with Perez Tours'],
    ['OVERLAY_TEXT_3', 'Certified park guides — safe waterfall jumps'],
    ['OVERLAY_CTA', 'Tap now — reserve your private transfer'],
    ['END_CARD_TITLE', 'Perez Tours - Puerto Plata'],
    [
      'NARRATION_SCRIPT',
      'Perez Tours meets you at the main front gate of Amber Cove — and certified park guides lead every waterfall jump.',
    ],
  ];

  for (const [field, value] of cases) {
    const { errors } = parseAndValidateStudioTask(makeValidEnglishTaskDescription({ [field]: value }));
    assert.ok(
      errors.some((e) => e.includes(field) && /guion|hyphen/i.test(e)),
      `Expected hyphen rejection on ${field}, got: ${errors.join('; ')}`
    );
  }
});

test('BRAND_RULES enforces Perez Tours attribution, blocks Carlos Perez personal name, and credits specialized park staff', () => {
  // 1. Personal name "Carlos Perez" or "Carlos" is strictly forbidden
  for (const field of ['OVERLAY_TEXT_1', 'END_CARD_TITLE', 'NARRATION_SCRIPT']) {
    const withCarlos = parseAndValidateStudioTask(
      makeValidEnglishTaskDescription({
        [field]:
          field === 'NARRATION_SCRIPT'
            ? 'Carlos Perez welcomes you at the main front gate of Amber Cove while certified park guides lead every waterfall jump.'
            : 'Private tours with Carlos Perez',
      })
    );
    assert.ok(
      withCarlos.errors.some((e) => e.includes(field) && /Carlos Perez|Perez Tours/i.test(e)),
      `Should reject personal name Carlos on ${field}, got: ${withCarlos.errors.join('; ')}`
    );
  }

  // 2. False claim that Perez Tours personally leads waterfalls/ziplines/boats/horses/snorkel
  const brandLeadsWaterfall = parseAndValidateStudioTask(
    makeValidEnglishTaskDescription({
      OVERLAY_TEXT_3: 'Waterfall adventure in Puerto Plata',
      NARRATION_SCRIPT:
        'Perez Tours picks you up at the main front gate of Amber Cove and Perez Tours leads you down the waterfalls.',
    })
  );
  assert.ok(
    brandLeadsWaterfall.errors.length > 0,
    'Should reject claiming Perez Tours leads waterfall jumps directly without park guides'
  );

  // 3. Mentions park activity (snorkel / caballos / tirolesas) without crediting specialized park staff
  const missingParkStaffEs = parseAndValidateStudioTask(
    makeValidSpanishTaskDescription({
      OVERLAY_TEXT_3: 'Aventura de caballos y snorkel en Puerto Plata',
      NARRATION_SCRIPT:
        'Perez Tours te recoge en el portón principal de Amber Cove para disfrutar un día increíble de caballos y snorkel en la costa norte.',
    })
  );
  assert.ok(
    missingParkStaffEs.errors.some((e) => /parque|park|especializad/i.test(e)),
    `Expected missing park staff error, got: ${missingParkStaffEs.errors.join('; ')}`
  );

  // 4. Mentions private transfer / pickup / main guide without crediting Perez Tours
  const missingBrand = parseAndValidateStudioTask(
    makeValidEnglishTaskDescription({
      OVERLAY_TEXT_1: 'Private Puerto Plata excursions and transfers',
      END_CARD_TITLE: 'Explore Puerto Plata Safely',
      NARRATION_SCRIPT:
        'Our local driver meets you at the main front gate of Amber Cove for your private transfer while certified park guides lead every waterfall jump.',
    })
  );
  assert.ok(
    missingBrand.errors.some((e) => /Perez Tours/i.test(e)),
    `Expected Perez Tours attribution error, got: ${missingBrand.errors.join('; ')}`
  );
});

test('BRAND_RULES enforces main front gate pickup for Amber Cove & Taino Bay and blocks inside-terminal promises', () => {
  const insideTerminalEn = parseAndValidateStudioTask(
    makeValidEnglishTaskDescription({
      OVERLAY_TEXT_2: 'Perez Tours meets you inside the terminal at Amber Cove',
      NARRATION_SCRIPT:
        'Perez Tours meets you inside the port terminal at Amber Cove and certified park guides lead every waterfall jump.',
    })
  );
  assert.ok(
    insideTerminalEn.errors.some((e) => /terminal|portón principal|main front gate/i.test(e)),
    `Expected inside-terminal rejection (EN), got: ${insideTerminalEn.errors.join('; ')}`
  );

  const insideTerminalEs = parseAndValidateStudioTask(
    makeValidSpanishTaskDescription({
      OVERLAY_TEXT_2: 'Recogida dentro de la terminal de Taino Bay',
      NARRATION_SCRIPT:
        'Perez Tours te recoge dentro del puerto de Taino Bay mientras el personal especializado de cada parque lidera el snorkel.',
    })
  );
  assert.ok(
    insideTerminalEs.errors.some((e) => /terminal|puerto|portón principal|main front gate/i.test(e)),
    `Expected inside-port rejection (ES), got: ${insideTerminalEs.errors.join('; ')}`
  );

  const missingFrontGate = parseAndValidateStudioTask(
    makeValidEnglishTaskDescription({
      OVERLAY_TEXT_2: 'Amber Cove and Taino Bay cruise excursions',
      NARRATION_SCRIPT:
        'Perez Tours picks up your cruise group at Amber Cove for a private transfer while certified park guides lead every zipline run.',
    })
  );
  assert.ok(
    missingFrontGate.errors.some((e) => /main front gate|portón principal/i.test(e)),
    `Expected missing main front gate error, got: ${missingFrontGate.errors.join('; ')}`
  );
});

test('BRAND_RULES blocks residential address Urbanización Arcoiris and Santo Domingo homonym @pereztours', () => {
  const residentialLeak = parseAndValidateStudioTask(
    makeValidSpanishTaskDescription({
      NARRATION_SCRIPT:
        'Perez Tours sale desde Urbanización Arcoiris hacia el portón principal de Amber Cove mientras el personal especializado del parque lidera las cascadas.',
    })
  );
  assert.ok(
    residentialLeak.errors.some((e) => /Arcoiris|residencial/i.test(e)),
    `Expected Urbanización Arcoiris block, got: ${residentialLeak.errors.join('; ')}`
  );

  const homonymLeak = parseAndValidateStudioTask(
    makeValidEnglishTaskDescription({
      OVERLAY_CTA: 'Follow us at @pereztours on Instagram',
    })
  );
  assert.ok(
    homonymLeak.errors.some((e) => /@pereztours/i.test(e)),
    `Expected @pereztours homonym block, got: ${homonymLeak.errors.join('; ')}`
  );
});

test('Kortex RESOURCE_EXHAUSTED detection and backoff pause handling work deterministically', () => {
  assert.equal(isKortexQuotaExhaustedError({ code: 8, message: 'Quota exceeded' }), true);
  assert.equal(isKortexQuotaExhaustedError({ code: 'resource-exhausted' }), true);
  assert.equal(isKortexQuotaExhaustedError(new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.')), true);
  assert.equal(isKortexQuotaExhaustedError(new Error('Network timeout')), false);

  const firstPause = computeQuotaBackoffMs(1, { baseMs: 60_000, maxMs: 900_000 });
  const thirdPause = computeQuotaBackoffMs(3, { baseMs: 60_000, maxMs: 900_000 });
  const cappedPause = computeQuotaBackoffMs(10, { baseMs: 60_000, maxMs: 900_000 });
  assert.equal(firstPause, 60_000);
  assert.equal(thirdPause, 240_000);
  assert.equal(cappedPause, 900_000);
});

test('normalizeRawCatalog accepts initial [] raw-catalog.json and preserves usado entries across merges', () => {
  const fromEmptyArray = normalizeRawCatalog([]);
  assert.deepEqual(fromEmptyArray.entries, []);
  assert.equal(fromEmptyArray.sourceFolderId, RAW_FOLDER_ID);

  const { catalog: c1, addedCount } = mergeCatalogEntries(
    [],
    [
      {
        id: '1RawClipAvail000001',
        name: 'amber_cove_gate.mp4',
        mediaType: 'video',
        durationSec: 6.4,
        resolution: '1080x1920',
        orientation: 'vertical',
        fps: 30,
        modifiedTime: '2026-12-28T12:00:00.000Z',
      },
      {
        id: '1RawClipUsed0000002',
        name: 'damajagua_jump.mp4',
        mediaType: 'video',
        durationSec: 5.1,
        resolution: '1920x1080',
        orientation: 'horizontal',
        fps: 59.94,
        modifiedTime: '2026-12-27T12:00:00.000Z',
      },
    ],
    { intakeFolderId: RAW_FOLDER_ID, nowIso: '2026-12-28T15:00:00.000Z' }
  );
  assert.equal(addedCount, 2);

  const cUsed = markCatalogFilesUsed(c1, ['1RawClipUsed0000002'], {
    taskId: 'task-prz-1',
    outputName: 'damajagua_reel.mp4',
    usedAt: '2026-12-28T16:00:00.000Z',
  });
  const { catalog: cRemerged } = mergeCatalogEntries(
    cUsed,
    [{ id: '1RawClipUsed0000002', name: 'damajagua_jump.mp4', status: 'disponible' }],
    { nowIso: '2026-12-28T17:00:00.000Z' }
  );
  assert.equal(cRemerged.entries.find((e) => e.id === '1RawClipUsed0000002').status, 'usado');

  const md = renderCatalogMarkdown(cRemerged);
  assert.match(md, /Perez Tours/);
  assert.match(md, /## Disponibles \(`disponible`\)/);
  assert.match(md, /## Usados \(`usado`\)/);
});

test('approval and error gates route to waiting_for (Luis) with MP4, Cover PNG, and Contact Sheet PNG links', () => {
  const doing = buildClaimDoingUpdate(1000);
  assert.deepEqual(doing, { columnId: 'doing', state: 'doing', updatedAt: 1000 });

  const approval = buildApprovalUpdate({
    outputName: 'damajagua_amber_cove_reel',
    videoMode: 'narrated_elevenlabs',
    videoUrl: 'https://drive.google.com/file/d/mp4id/view',
    coverUrl: 'https://drive.google.com/file/d/coverid/view',
    contactSheetUrl: 'https://drive.google.com/file/d/sheetid/view',
    durationSec: 16.2,
    lufs: -14.1,
    usedRawIds: ['1RawClipUsed0000002'],
    nowMs: 2000,
  });
  assert.equal(approval.update.columnId, 'waiting_for');
  assert.equal(approval.update.state, 'waiting_for');
  assert.equal(approval.update.assignee, 'Luis');
  assert.match(approval.comment.text, /mp4id/);
  assert.match(approval.comment.text, /coverid/);
  assert.match(approval.comment.text, /sheetid/);

  const errUpdate = buildErrorUpdate({
    errorMessage: 'Validation failed',
    step: 'parse_and_validate',
    nowMs: 3000,
  });
  assert.equal(errUpdate.update.columnId, 'waiting_for');
  assert.equal(errUpdate.update.assignee, 'Luis');
  assert.equal(sanitizeOutputSlug('¡Puerto Plata 2027!'), 'Puerto_Plata_2027');
});

test('buildMetaNormalizeFfmpegArgs and real ffmpeg/ffprobe/ebur128 verification enforce Meta-safe BT.709 and 100% muted raw audio', () => {
  const narratedArgs = buildMetaNormalizeFfmpegArgs({
    videoPath: 'remotion-raw.mp4',
    wavPath: 'elevenlabs-mix.wav',
    finalMp4Path: 'final-narrated.mp4',
  });
  const narratedJoined = narratedArgs.join(' ');
  assert.match(narratedJoined, /-r 30 -fps_mode cfr/);
  assert.match(narratedJoined, /-c:v libx264 -profile:v high -level:v 4\.1 -pix_fmt yuv420p/);
  assert.match(narratedJoined, /-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709/);
  assert.match(narratedJoined, /-c:a aac -b:a 192k -ar 48000 -ac 2/);
  assert.match(narratedJoined, /-movflags \+faststart final-narrated\.mp4$/);
  assert.ok(!narratedArgs.includes('0:a?'), 'Must never map original raw video audio stream');

  const brollArgs = buildMetaNormalizeFfmpegArgs({
    videoPath: 'remotion-raw.mp4',
    wavPath: null,
    finalMp4Path: 'final-broll.mp4',
  });
  assert.ok(brollArgs.includes('-an'), 'broll_only without voice track must pass -an to strip 100% of audio');
  assert.ok(!brollArgs.includes('0:a?'));

  assert.equal(parseEbur128IntegratedLufs('Summary:\n  Integrated loudness:\n    I:         -14.1 LUFS\n'), -14.1);

  // Real end-to-end FFmpeg + ffprobe + ebur128 + contact sheet smoke test on a synthetic 1080x1920 clip
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prz-meta-test-'));
  try {
    const srcMp4 = path.join(tmpDir, 'src-with-raw-audio.mp4');
    const voiceWav = path.join(tmpDir, 'voice-14lufs.wav');
    const outBroll = path.join(tmpDir, 'out-broll.mp4');
    const outNarrated = path.join(tmpDir, 'out-narrated.mp4');
    const outSheet = path.join(tmpDir, 'out-contact-sheet.png');

    // Create a synthetic 2s clip WITH noisy original audio + full-range yuvj420p to prove normalization fixes both
    const genSrc = spawnSync('ffmpeg', [
      '-y',
      '-f', 'lavfi', '-i', 'color=c=0x0B2538:s=1080x1920:r=30:d=2',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
      '-pix_fmt', 'yuvj420p',
      '-c:v', 'libx264', '-c:a', 'aac',
      srcMp4,
    ], { encoding: 'utf8' });
    assert.equal(genSrc.status, 0, genSrc.stderr);

    // Normalize in broll_only mode (-an): must strip original audio and output tv/bt709/yuv420p/High@4.1
    const normBroll = spawnSync('ffmpeg', buildMetaNormalizeFfmpegArgs({
      videoPath: srcMp4,
      wavPath: null,
      finalMp4Path: outBroll,
    }), { encoding: 'utf8' });
    assert.equal(normBroll.status, 0, normBroll.stderr);

    const brollVerification = verifyMetaSafeMp4(outBroll, { expectAudio: false });
    assert.equal(brollVerification.ok, true, brollVerification.errors.join('; '));
    assert.equal(brollVerification.hasAudio, false);

    // Create a -14 LUFS 48kHz stereo voice track and normalize in narrated_elevenlabs mode
    const genVoice = spawnSync('ffmpeg', [
      '-y',
      '-f', 'lavfi', '-i', 'sine=frequency=220:duration=2',
      '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9',
      '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
      voiceWav,
    ], { encoding: 'utf8' });
    assert.equal(genVoice.status, 0, genVoice.stderr);

    const normNarrated = spawnSync('ffmpeg', buildMetaNormalizeFfmpegArgs({
      videoPath: srcMp4,
      wavPath: voiceWav,
      finalMp4Path: outNarrated,
    }), { encoding: 'utf8' });
    assert.equal(normNarrated.status, 0, normNarrated.stderr);

    const narratedVerification = verifyMetaSafeMp4(outNarrated, { expectAudio: true });
    assert.equal(narratedVerification.ok, true, narratedVerification.errors.join('; '));
    assert.equal(narratedVerification.hasAudio, true);
    assert.ok(Math.abs(narratedVerification.integratedLufs - -14) <= 2.5);

    // Generate contact sheet PNG and verify it exists and is non-empty
    generateContactSheetPng(outNarrated, outSheet, { durationSec: 2 });
    assert.equal(fs.existsSync(outSheet), true);
    assert.ok(fs.statSync(outSheet).size > 500);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('classifyOrientation, parseFfprobeMediaInfo, and validateRenderedMp4Probe catch non-compliant streams', () => {
  assert.equal(classifyOrientation(1080, 1920), 'vertical');
  assert.equal(classifyOrientation(1920, 1080), 'horizontal');
  assert.equal(classifyOrientation(1080, 1080), 'cuadrado');

  const media = parseFfprobeMediaInfo(
    {
      format: { duration: '8.75' },
      streams: [
        {
          codec_type: 'video',
          width: 1920,
          height: 1080,
          r_frame_rate: '30/1',
          side_data_list: [{ rotation: 90 }],
        },
      ],
    },
    'video/mp4'
  );
  assert.equal(media.resolution, '1080x1920');
  assert.equal(media.orientation, 'vertical');

  const badProbeErrors = validateRenderedMp4Probe(
    {
      streams: [
        {
          codec_type: 'video',
          codec_name: 'h264',
          profile: 'Baseline',
          level: 31,
          width: 720,
          height: 1280,
          pix_fmt: 'yuvj420p',
          color_range: 'pc',
          color_space: 'smpte170m',
          color_primaries: 'smpte170m',
          color_transfer: 'smpte170m',
          r_frame_rate: '24/1',
        },
        {
          codec_type: 'audio',
          codec_name: 'aac',
          sample_rate: '44100',
          channels: 1,
        },
      ],
    },
    { expectAudio: false }
  );
  assert.ok(badProbeErrors.length >= 6);
});
