// Hybrid Dual Google Cloud Text-to-Speech router for Jalan Korea v2.0.
// - Zone A (Ultra-accurate pronunciation): Hangul vowels/consonants (자음·모음) & short words <= 3 Korean characters
//   -> Uses Google Cloud TTS WaveNet / Standard (`ko-KR-Wavenet-A`, fallback `ko-KR-Standard-A`) at clear syllable pace.
// - Zone B (Natural conversational speech): Dialogues, K-Drama lines, and sentences >= 4 characters
//   -> Uses Google Cloud TTS Chirp3-HD (`ko-KR-Chirp3-HD-*`) with distinct female & male character voices.
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { playUri } from './lib/audioPlayer';

const KEY = process.env.EXPO_PUBLIC_GOOGLE_TTS_API_KEY;
export const googleTtsOn = Boolean(KEY);

/** Named character voices: 4 women (f1-f4) and 3 men (m1-m3). */
export type Voice = 'f1' | 'f2' | 'f3' | 'f4' | 'm1' | 'm2' | 'm3';

/** Explicit speech engine mode override; 'auto' applies the Hybrid Dual Korean Audio routing rule. */
export type AudioZone = 'auto' | 'precise' | 'natural';

const CHIRP3_VOICES: Record<Voice, string> = {
  f1: 'ko-KR-Chirp3-HD-Aoede',
  f2: 'ko-KR-Chirp3-HD-Despina',
  f3: 'ko-KR-Chirp3-HD-Achernar',
  f4: 'ko-KR-Chirp3-HD-Callirrhoe',
  m1: 'ko-KR-Chirp3-HD-Achird',
  m2: 'ko-KR-Chirp3-HD-Algenib',
  m3: 'ko-KR-Chirp3-HD-Charon',
};

const PRECISE_VOICES: Record<'female' | 'male', string[]> = {
  female: ['ko-KR-Wavenet-A', 'ko-KR-Standard-A'],
  male: ['ko-KR-Wavenet-C', 'ko-KR-Standard-C'],
};

/** Strips punctuation & spaces to count core Hangul/letter length for Hybrid Audio routing. */
const coreText = (text: string) => text.replace(/[\s.,?!~…"'()\-–—:;/·\[\]{}]/g, '');

/** Detects standalone Hangul jamo (consonants/vowels) or short words <= 3 chars (Zone A: Precise). */
export function resolveAudioZone(text: string, hint: AudioZone = 'auto'): 'precise' | 'natural' {
  if (hint === 'precise' || hint === 'natural') return hint;
  const trimmed = text.trim();
  // Pure Hangul jamo (ㄱ-ㅎ, ㅏ-ㅣ) always uses precise pronunciation
  if (/^[\u3131-\u3163\u1100-\u11FF\s,·/]+$/.test(trimmed)) return 'precise';
  // Multi-word sentence or sentence-ending punctuation -> natural conversational model
  if (/[?!.]/.test(trimmed) && coreText(trimmed).length > 3) return 'natural';
  const len = [...coreText(trimmed)].length;
  return len <= 3 ? 'precise' : 'natural';
}

/** Converts bare Hangul jamo into speakable syllable cues so Google TTS articulates consonants & vowels cleanly. */
const JAMO_SPEECH: Record<string, string> = {
  ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷',
  ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗',
  ㄲ: '쌍기역', ㄸ: '쌍디귿', ㅃ: '쌍비읍', ㅆ: '쌍시옷', ㅉ: '쌍지읒',
  ㅏ: '아', ㅑ: '야', ㅓ: '어', ㅕ: '여', ㅗ: '오', ㅛ: '요', ㅜ: '우', ㅠ: '유', ㅡ: '으', ㅣ: '이',
  ㅐ: '애', ㅒ: '얘', ㅔ: '에', ㅖ: '예', ㅘ: '와', ㅙ: '왜', ㅚ: '외', ㅝ: '워', ㅞ: '웨', ㅟ: '위', ㅢ: '의',
};

export function normalizeKoreanSpeech(text: string): string {
  const t = text.trim();
  if (t.length === 1 && JAMO_SPEECH[t]) return JAMO_SPEECH[t];
  return t;
}

const cache = new Map<string, Promise<string>>();
let seq = 0;
export const cancelGoogleTts = () => { seq++; };

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const hash = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(16);
};

function calibrateRate(zone: 'precise' | 'natural', rate: number): { ttsRate: number; playRate: number } {
  if (zone === 'precise') {
    const ttsRate = rate <= 0.65 ? 0.68 : Math.max(0.75, Math.min(0.88, rate));
    return { ttsRate, playRate: 1 };
  }
  // Chirp3-HD natural conversational pacing
  const ttsRate = rate <= 0.65 ? 0.74 : Math.max(0.76, Math.min(0.92, +(rate * 0.94).toFixed(2)));
  const playRate = rate <= 0.65 ? 0.86 : 1;
  return { ttsRate, playRate };
}

async function synthesize(text: string, voiceName: string, ttsRate: number): Promise<string> {
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: 'ko-KR', name: voiceName },
      audioConfig: { audioEncoding: 'MP3', speakingRate: ttsRate },
    }),
  });
  if (!res.ok) throw new Error(`Google TTS ${res.status} (${voiceName})`);
  const { audioContent } = (await res.json()) as { audioContent: string };
  const data = bytes(audioContent);
  if (Platform.OS === 'web') return URL.createObjectURL(new Blob([data], { type: 'audio/mpeg' }));
  const file = new File(Paths.cache, `jk-tts-${hash(`${voiceName}|${ttsRate}|${text}`)}.mp3`);
  if (!file.exists) {
    file.create();
    await file.write(data);
  }
  return file.uri;
}

async function fetchHybridAudio(text: string, zone: 'precise' | 'natural', ttsRate: number, voice?: Voice): Promise<string> {
  const speakText = normalizeKoreanSpeech(text);
  const isMale = voice === 'm1' || voice === 'm2' || voice === 'm3';
  const candidates =
    zone === 'precise'
      ? PRECISE_VOICES[isMale ? 'male' : 'female']
      : [CHIRP3_VOICES[voice ?? 'f1'], PRECISE_VOICES[isMale ? 'male' : 'female'][0]];

  let lastErr: unknown;
  for (const name of candidates) {
    try {
      return await synthesize(speakText, name, ttsRate);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error('Google TTS unavailable');
}

/** Speaks Korean text using Hybrid Dual Routing (Zone A: WaveNet/Standard for Hangul & <=3 chars; Zone B: Chirp3-HD for natural sentences & dialogues). */
export function speakGoogleKorean(
  text: string,
  rate: number,
  onFail: () => void,
  voice?: Voice,
  onDone?: () => void,
  zoneHint: AudioZone = 'auto',
) {
  const mine = ++seq;
  const zone = resolveAudioZone(text, zoneHint);
  const { ttsRate, playRate } = calibrateRate(zone, rate);
  const k = `${zone}|${ttsRate}|${voice ?? 'f1'}|${text}`;
  let p = cache.get(k);
  if (!p) {
    p = fetchHybridAudio(text, zone, ttsRate, voice);
    cache.set(k, p);
    p.catch(() => cache.delete(k));
  }
  p.then((uri) => {
    if (mine === seq && !playUri(uri, () => { if (mine === seq) onDone?.(); }, playRate)) onFail();
  }).catch(() => {
    if (mine === seq) onFail();
  });
}
