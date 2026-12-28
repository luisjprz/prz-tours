import 'dotenv/config';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';

export const PEREZ_TOURS_VOICE_ID =
  process.env.ELEVENLABS_VOICE_ID || 'ImcEJL2XLPEuXxA2j7Lt';

export const PEREZ_TOURS_MODEL_ID =
  process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';

export const PEREZ_TOURS_VOICE_SETTINGS = {
  stability: 0.5,
  similarityBoost: 0.78,
};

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
