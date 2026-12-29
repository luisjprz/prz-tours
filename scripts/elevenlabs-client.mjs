import 'dotenv/config';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';

export const ELEVENLABS_VOICE_ES_ID = 'ImcEJL2XLPEuXxA2j7Lt'; // Carlos David (es-dominican)
export const ELEVENLABS_VOICE_EN_ID = 'iP95p4xoKVk53GoZ742B'; // Chris - Charming, Down-to-Earth (en-US)

export const ELEVENLABS_VOICE_NAMES = {
  es: 'Carlos David',
  en: 'Chris - Charming, Down-to-Earth',
};

export const ELEVENLABS_VOICE_BY_LANG = {
  es: process.env.ELEVENLABS_VOICE_ID_ES || process.env.ELEVENLABS_VOICE_ID || ELEVENLABS_VOICE_ES_ID,
  en: process.env.ELEVENLABS_VOICE_ID_EN || ELEVENLABS_VOICE_EN_ID,
};

export const ELEVENLABS_VOICE_SETTINGS_BY_LANG = {
  es: {
    stability: 0.5,
    similarityBoost: 0.78,
    useSpeakerBoost: true,
  },
  en: {
    stability: 0.62,
    similarityBoost: 0.75,
    style: 0.08,
    useSpeakerBoost: true,
    speed: 0.94,
  },
};

export const PEREZ_TOURS_VOICE_ID =
  process.env.ELEVENLABS_VOICE_ID || ELEVENLABS_VOICE_ES_ID;

export const PEREZ_TOURS_MODEL_ID =
  process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';

export const PEREZ_TOURS_VOICE_SETTINGS = ELEVENLABS_VOICE_SETTINGS_BY_LANG.es;

export function getElevenLabsVoiceConfig(lang = 'es') {
  const normalized = String(lang || 'es').toLowerCase().startsWith('en') ? 'en' : 'es';
  return {
    lang: normalized,
    name: ELEVENLABS_VOICE_NAMES[normalized],
    voiceId: ELEVENLABS_VOICE_BY_LANG[normalized],
    modelId: PEREZ_TOURS_MODEL_ID,
    voiceSettings: ELEVENLABS_VOICE_SETTINGS_BY_LANG[normalized],
  };
}

let cachedClient = null;

export function getElevenLabsApiKey() {
  return process.env.ELEVENLABS_API_KEY || process.env.ELEVENLABS_API || '';
}

export function getElevenLabsClient() {
  const apiKey = getElevenLabsApiKey();
  if (!apiKey) {
    throw new Error(
      'Falta ELEVENLABS_API_KEY (o ELEVENLABS_API) en el entorno para VIDEO_MODE: narrated_elevenlabs.'
    );
  }
  if (!cachedClient) {
    cachedClient = new ElevenLabsClient({ apiKey });
  }
  return cachedClient;
}
