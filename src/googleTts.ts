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
  female: ['ko-KR-Standard-A', 'ko-KR-Wavenet-A'],
  male: ['ko-KR-Standard-C', 'ko-KR-Wavenet-C'],
};

/** Strips punctuation & spaces to count core Hangul/letter length for Hybrid Audio routing. */
const coreText = (text: string) => text.replace(/[\s.,?!~…"'()\-–—:;/·\[\]{}]/g, '');

/**
 * Strict 2-Zone Korean Audio Router:
 * - Zone A ('precise'): Standalone Hangul jamo (ㄱ-ㅎ, ㅏ-ㅣ) OR any 1~3 character word (e.g. 아, 오이, 자두, 원숭이, 복숭아).
 *   ALWAYS routed to accurate standard/WaveNet/device TTS (never AI conversational models that distort short syllables).
 * - Zone B ('natural'): 4+ character words, phrases, and full sentences / K-Drama dialogues.
 *   Routed to natural human Korean speech (Chirp3-HD / studio voice).
 */
export function resolveAudioZone(text: string, hint: AudioZone = 'auto'): 'precise' | 'natural' {
  if (hint === 'precise') return 'precise';
  const trimmed = text.trim();
  // Pure Hangul jamo (ㄱ-ㅎ, ㅏ-ㅣ) ALWAYS uses precise pronunciation
  if (/^[\u3131-\u3163\u1100-\u11FF\s,·/]+$/.test(trimmed)) return 'precise';
  const len = [...coreText(trimmed)].length;
  // 1~3 Korean characters ALWAYS use precise clear audio (even if caller passed hint='natural')
  if (len <= 3) return 'precise';
  return 'natural';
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
  return t
    // Replace any standalone bare Hangul jamo (e.g. ㅏ, ㅓ, ㅗ, ㅜ, ㄱ) with its exact Korean spoken syllable
    .replace(/[\u3131-\u3163]/g, (ch) => JAMO_SPEECH[ch] ?? ch)
    // Remove expressive wave/tilde symbols (e.g. "또 와~" -> "또 와") so TTS never says "물결표"
    .replace(/[~～]+/g, '')
    // Turn ellipses into a soft pause instead of reading "말줄임표"
    .replace(/…+|\.{2,}/g, ', ')
    // Strip standalone Korean chat laughter/crying jamo (ㅎㅎ, ㅋㅋ, ㅠㅠ, ㅜㅜ)
    .replace(/(^|\s)[ㅋㅎㅠㅜ]{2,}(?=\s|[.,?!]|$)/g, ' ')
    // Strip emojis & decorative symbols / arrows / stars / quotation marks
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[·•→←↔★☆♥♡♪♫※—–|/"'“”‘’()\[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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
    const ttsRate = rate <= 0.65 ? 0.68 : Math.max(0.72, Math.min(0.9, rate));
    return { ttsRate, playRate: 1 };
  }
  // Chirp3-HD natural conversational pacing (respects slower rates such as K-Drama 0.85)
  const ttsRate = rate <= 0.65 ? 0.75 : Math.max(0.78, Math.min(1.02, +rate.toFixed(2)));
  const playRate = rate <= 0.65 ? 0.9 : 1;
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

const NEURAL2_FALLBACK: Record<'female' | 'male', string> = {
  female: 'ko-KR-Neural2-A',
  male: 'ko-KR-Neural2-C',
};

async function fetchHybridAudio(text: string, zone: 'precise' | 'natural', ttsRate: number, voice?: Voice): Promise<string> {
  const speakText = normalizeKoreanSpeech(text);
  const isMale = voice === 'm1' || voice === 'm2' || voice === 'm3';
  const gender = isMale ? 'male' : 'female';
  const candidates =
    zone === 'precise'
      ? PRECISE_VOICES[gender]
      : [CHIRP3_VOICES[voice ?? 'f1'], NEURAL2_FALLBACK[gender], PRECISE_VOICES[gender][0]];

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
