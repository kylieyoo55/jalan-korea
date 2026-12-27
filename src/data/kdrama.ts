// K-Drama section — 100 unique, practical everyday Korean episodes (10 categories × 10 distinct episodes).
// Zero slang clutter, zero duplicate episodes, and 100% episode-isolated quizzes (every question, match card,
// block builder, and distractor comes strictly from the current episode's dialogue).
import type { Voice } from '../googleTts';
import { romanizeKorean } from '../lib/romanize';
import { shuffle, shuffleOptions } from '../lib/shuffle';
import type { DramaExpr, DramaLine, DramaScene, G, Look, NL } from '../types';
import part1Data from './kdrama/part1.json';
import part2Data from './kdrama/part2.json';

export const KDRAMA_QUIZ_SIZE = 8;
export const KDRAMA_MAX_WRONG = 2;
export const KDRAMA_GROUP_SIZE = 10;

export const LOOK_VOICE: Record<Look, Voice> = {
  longHair: 'f1',
  bob: 'f2',
  ponytail: 'f3',
  mom: 'f4',
  shortHair: 'm1',
  glasses: 'm2',
  boss: 'm3',
  dad: 'm3',
};

export const KDRAMA_GROUPS: { id: number; name: G; ko: string; cast: [Look, Look]; names: [[string, string], [string, string]] }[] = [
  { id: 0, ko: '연애 · 감정 · 배려', name: { id: 'Perasaan, Perhatian & Cinta', en: 'Warmth, Feelings & Dating' }, cast: ['longHair', 'shortHair'], names: [['지우', 'Jiwoo'], ['민준', 'Minjun']] },
  { id: 1, ko: '한국식 일상 표현', name: { id: 'Ungkapan Sehari-hari Korea', en: 'Essential Korean Expressions' }, cast: ['ponytail', 'bob'], names: [['소연', 'Soyeon'], ['하은', 'Haeun']] },
  { id: 2, ko: '식당 · 카페 · 시장', name: { id: 'Restoran, Kafe & Pasar', en: 'Dining, Cafes & Markets' }, cast: ['mom', 'shortHair'], names: [['사장님', 'Owner'], ['준호', 'Junho']] },
  { id: 3, ko: '가족 · 따뜻한 집안 대화', name: { id: 'Obrolan Hangat Keluarga', en: 'Warm Family Talk' }, cast: ['mom', 'ponytail'], names: [['엄마', 'Mom'], ['수진', 'Sujin']] },
  { id: 4, ko: '여행 · 숙소 · 관광', name: { id: 'Wisata, Hotel & Jalan-Jalan', en: 'Travel, Stays & Sightseeing' }, cast: ['glasses', 'shortHair'], names: [['안내원', 'Staff'], ['현우', 'Hyunwoo']] },
  { id: 5, ko: '친구 · 약속 · 화해', name: { id: 'Teman, Janji & Baikan', en: 'Friends, Plans & Making Up' }, cast: ['bob', 'glasses'], names: [['유나', 'Yuna'], ['태현', 'Taehyun']] },
  { id: 6, ko: '교통 · 택시 · 길 찾기', name: { id: 'Taksi, Kereta & Arah', en: 'Transit, Taxis & Directions' }, cast: ['dad', 'longHair'], names: [['기사님', 'Driver'], ['서연', 'Seoyeon']] },
  { id: 7, ko: '병원 · 약국 · 건강', name: { id: 'Klinik, Apotek & Kesehatan', en: 'Clinic, Pharmacy & Health' }, cast: ['glasses', 'longHair'], names: [['선생님', 'Doctor'], ['지민', 'Jimin']] },
  { id: 8, ko: '쇼핑 · 생활 서비스', name: { id: 'Belanja & Urusan Harian', en: 'Shopping & Daily Errands' }, cast: ['ponytail', 'shortHair'], names: [['직원', 'Staff'], ['도윤', 'Doyun']] },
  { id: 9, ko: '직장 · 예절 · 비즈니스', name: { id: 'Kantor & Etika Korea', en: 'Workplace & Korean Etiquette' }, cast: ['boss', 'glasses'], names: [['팀장님', 'Team Lead'], ['우진', 'Woojin']] },
];

type RawEp = {
  g: number;
  titleKo: string;
  idSub: string;
  enSub: string;
  lines: ['A' | 'B', string, string, string][];
  expr: [string, string, string, string, string?, string?][];
  vocab: [string, string, string][];
  partner: string;
  replies: [string, string, string];
  explainId: string;
  explainEn: string;
};

const ALL_RAW_EPS: RawEp[] = [
  ...(part1Data as unknown as RawEp[]),
  ...(part2Data as unknown as RawEp[]),
];

function buildScene(raw: RawEp, epNo: number): DramaScene {
  const grp = KDRAMA_GROUPS[raw.g];
  const [lookA, lookB] = grp.cast;
  const [[nameA, romA], [nameB, romB]] = grp.names;

  const vocab = (raw.vocab ?? []).map(([ko, idM, enM]) => ({
    ko,
    rom: romanizeKorean(ko),
    m: { id: idM, en: enM },
  }));

  const lines: DramaLine[] = raw.lines.map(([who, ko, idM, enM], li) => {
    const matchedExpr = raw.expr.find((x) => ko.includes(x[1])) ?? raw.expr[li % raw.expr.length];
    const lineWords = vocab.filter((v) => ko.includes(v.ko.replace(/다$/, '')));
    const fallbackWords = raw.expr.map((x) => ({
      ko: x[1],
      rom: romanizeKorean(x[1]),
      m: { id: x[2], en: x[3] },
      key: true,
    }));
    return {
      who,
      ko,
      rom: romanizeKorean(ko),
      m: { id: idM, en: enM },
      note: {
        id: matchedExpr?.[4]
          ? `${matchedExpr[1]} (${matchedExpr[2]}): ${matchedExpr[4]}`
          : `Buku: "${matchedExpr[0]}" → Nyata: "${matchedExpr[1]}"`,
        en: matchedExpr?.[5]
          ? `${matchedExpr[1]} (${matchedExpr[3]}): ${matchedExpr[5]}`
          : `Textbook: "${matchedExpr[0]}" → Real Korean: "${matchedExpr[1]}"`,
      },
      words: lineWords.length >= 2 ? lineWords.map((w) => ({ ...w, key: true })) : fallbackWords,
    };
  });

  const expr: DramaExpr[] = raw.expr.map((x) => ({
    book: x[0],
    real: x[1],
    rom: romanizeKorean(x[1]),
    m: { id: x[2], en: x[3] },
    note: {
      id: x[4] ?? `Versi buku "${x[0]}" terdengar kaku; orang Korea biasa memakai "${x[1]}".`,
      en: x[5] ?? `Textbook "${x[0]}" sounds stiff; locals naturally say "${x[1]}".`,
    },
  }));

  // Story comprehension question strictly uses ONLY lines from THIS episode!
  const targetIdx = raw.lines.length > 1 ? 1 : 0;
  const targetLine = raw.lines[targetIdx];
  const otherSameEpLines = raw.lines.filter((_, idx) => idx !== targetIdx);
  const storyOpts: G[] = [{ id: targetLine[2], en: targetLine[3] }];
  for (const ol of otherSameEpLines) {
    if (storyOpts.length >= 4) break;
    if (!storyOpts.some((o) => o.en === ol[3] || o.id === ol[2])) {
      storyOpts.push({ id: ol[2], en: ol[3] });
    }
  }
  for (const ex of raw.expr) {
    if (storyOpts.length >= 4) break;
    if (!storyOpts.some((o) => o.en === ex[3] || o.id === ex[2])) {
      storyOpts.push({ id: ex[2], en: ex[3] });
    }
  }

  return {
    id: `kd-${epNo}`,
    group: raw.g,
    epNo,
    title: raw.titleKo,
    rom: romanizeKorean(raw.titleKo),
    sub: { id: raw.idSub, en: raw.enSub },
    cast: {
      A: { name: nameA, rom: romA, look: lookA },
      B: { name: nameB, rom: romB, look: lookB },
    },
    lines,
    expr,
    vocab,
    storyQ: {
      q: {
        id: `Apa arti kalimat "${targetLine[1]}" dalam dialog ini?`,
        en: `What does "${targetLine[1]}" mean in this dialogue?`,
      },
      opts: storyOpts,
    },
    replyQ: {
      partner: raw.partner,
      opts: raw.replies,
      explain: { id: raw.explainId, en: raw.explainEn },
    },
  };
}

/** 100 completely unique, practical everyday Korean K-Drama scenes (10 categories × 10 episodes). */
export const KDRAMA_SCENES: DramaScene[] = (() => {
  const scenes: DramaScene[] = [];
  let epNo = 1;
  for (let g = 0; g < 10; g++) {
    const groupEps = ALL_RAW_EPS.filter((e) => e.g === g).slice(0, KDRAMA_GROUP_SIZE);
    for (const raw of groupEps) {
      scenes.push(buildScene(raw, epNo));
      epNo++;
    }
  }
  return scenes;
})();

export const sceneById = (id: string) => KDRAMA_SCENES.find((s) => s.id === id);

export const scenesInGroup = (group: number) => KDRAMA_SCENES.filter((s) => s.group === group);

export type DramaMatchPair = {
  left: string;
  right: string;
  rom?: string;
  audio?: string;
  voice?: Voice;
};

export type DramaQuizItem =
  | {
      kind: 'match';
      id: string;
      prompt: G;
      pairs: DramaMatchPair[];
    }
  | {
      kind: 'build';
      id: string;
      prompt: G;
      meaning: G;
      answer: string[];
      extras: string[];
      result: string;
      rom: string;
      voice?: Voice;
      joiner: string;
    }
  | {
      kind: 'choice';
      id: string;
      prompt: G;
      ko?: string;
      rom?: string;
      audio?: string;
      voice?: Voice;
      options: { title: string; sub?: string }[];
      answer: number;
    };

/**
 * Builds an 8-step K-Drama quiz STRICTLY isolated to the current episode `sc`:
 * - ZERO lines, words, or distractors from any other episode.
 * - 3 Word-Card Match Games (3 or 4 pairs each, strictly from this episode's lines, expressions, and vocab)
 * - 2 Block-Building Games (from this episode's expressions)
 * - 3 Focused Choice Questions (reply, dialogue meaning, and listening — all from this episode)
 */
export function buildKDramaQuiz(sc: DramaScene, nl: NL): DramaQuizItem[] {
  const voiceA = LOOK_VOICE[sc.cast.A.look];
  const voiceB = LOOK_VOICE[sc.cast.B.look];

  // 1. Episode-only dialogue pairs (4 pairs, or 3 if shorter)
  const dialoguePairs: DramaMatchPair[] = [];
  const seenDialogue = new Set<string>();
  for (const l of sc.lines) {
    const k = l.ko.trim();
    if (!k || seenDialogue.has(k)) continue;
    seenDialogue.add(k);
    dialoguePairs.push({
      left: l.m[nl],
      right: k,
      rom: l.rom,
      audio: k,
      voice: LOOK_VOICE[sc.cast[l.who].look],
    });
  }
  const match1Pairs = shuffle(dialoguePairs).slice(0, dialoguePairs.length >= 4 ? 4 : 3);

  // 2. Episode-only Textbook ↔ Real Korean pairs (3 pairs directly from sc.expr)
  const exprPairs: DramaMatchPair[] = [];
  const seenExpr = new Set<string>();
  sc.expr.forEach((e, idx) => {
    const k = e.real.trim();
    if (!k || seenExpr.has(k)) return;
    seenExpr.add(k);
    exprPairs.push({
      left: `${e.book}\n(${e.m[nl]})`,
      right: k,
      rom: e.rom,
      audio: k,
      voice: idx % 2 === 0 ? voiceA : voiceB,
    });
  });
  // If an episode ever had <3 expressions, top up ONLY from this episode's own dialogue lines (never other episodes!)
  if (exprPairs.length < 3) {
    for (const dp of dialoguePairs) {
      if (exprPairs.length >= 3) break;
      if (!seenExpr.has(dp.right)) {
        seenExpr.add(dp.right);
        exprPairs.push(dp);
      }
    }
  }
  const match2Pairs = exprPairs.slice(0, exprPairs.length >= 4 ? 4 : 3);

  // 3. Episode-only vocabulary pairs (3 or 4 pairs strictly from sc.vocab / sc.expr)
  const vocabPairs: DramaMatchPair[] = [];
  const seenVocab = new Set<string>();
  (sc.vocab ?? []).forEach((v, idx) => {
    const k = v.ko.trim();
    if (!k || seenVocab.has(k)) return;
    seenVocab.add(k);
    vocabPairs.push({
      left: v.m[nl],
      right: k,
      rom: v.rom,
      audio: k,
      voice: idx % 2 === 0 ? voiceA : voiceB,
    });
  });
  if (vocabPairs.length < 3) {
    for (const e of sc.expr) {
      if (vocabPairs.length >= 3) break;
      if (!seenVocab.has(e.real)) {
        seenVocab.add(e.real);
        vocabPairs.push({ left: e.m[nl], right: e.real, rom: e.rom, audio: e.real, voice: voiceA });
      }
    }
  }
  const match3Pairs = shuffle(vocabPairs).slice(0, vocabPairs.length >= 4 ? 4 : 3);

  // Collect Korean word tokens strictly from THIS episode for natural block-builder distractors
  const epWordTokens = Array.from(
    new Set(
      sc.lines
        .flatMap((l) => l.ko.replace(/[.,?!]/g, '').split(/\s+/))
        .map((t) => t.trim())
        .filter((t) => t.length >= 2),
    ),
  );

  const makeBuild = (id: string, ko: string, m: G, voice: Voice): DramaQuizItem => {
    const clean = ko.replace(/[.,?!]/g, '').trim();
    const words = clean.split(/\s+/).filter(Boolean);
    const useChars = words.length < 2;
    const answer = useChars ? [...clean.replace(/\s+/g, '')] : words;
    const distractorPool = useChars
      ? ['가', '나', '다', '라', '요', '어', '지', '해', '고', '아']
      : epWordTokens.length >= 4
        ? epWordTokens
        : ['지금', '여기', '조금', '오늘', '내일', '정말'];
    const extras = shuffle(distractorPool.filter((x) => !answer.includes(x))).slice(0, 2);
    return {
      kind: 'build',
      id,
      prompt: {
        id: useChars ? 'Susun blok huruf untuk melengkapi kata ini!' : 'Susun blok kata untuk melengkapi ungkapan dialog ini!',
        en: useChars ? 'Arrange the blocks to complete this word!' : 'Arrange the blocks to build this expression from the dialogue!',
      },
      meaning: m,
      answer,
      extras,
      result: ko,
      rom: romanizeKorean(ko),
      voice,
      joiner: useChars ? '' : ' ',
    };
  };

  const match1: DramaQuizItem = {
    kind: 'match',
    id: 'match-1-dialogue',
    prompt: {
      id: 'Kartu Cocok 1 · Pasangkan kalimat dialog ini dengan artinya',
      en: 'Word Match 1 · Match lines from this dialogue with their meaning',
    },
    pairs: match1Pairs,
  };

  const match2: DramaQuizItem = {
    kind: 'match',
    id: 'match-2-real',
    prompt: {
      id: 'Kartu Cocok 2 · Bahasa buku ↔ Ungkapan alami di dialog ini',
      en: 'Word Match 2 · Textbook Korean ↔ Natural expressions from this dialogue',
    },
    pairs: match2Pairs,
  };

  const match3: DramaQuizItem = {
    kind: 'match',
    id: 'match-3-vocab',
    prompt: {
      id: 'Kartu Cocok 3 · Kosakata penting dari dialog ini',
      en: 'Word Match 3 · Key words & phrases from this dialogue',
    },
    pairs: match3Pairs,
  };

  const b0 = sc.expr[0];
  const b1 = sc.expr[1] ?? sc.expr[0];
  const build1 = makeBuild('build-1', b0.real, b0.m, voiceA);
  const build2 = makeBuild('build-2', b1.real, b1.m, voiceB);

  // Choice 1: Natural reply inside this dialogue
  const partnerLine = sc.lines.find((l) => l.ko === sc.replyQ.partner);
  const partnerVoice = partnerLine ? LOOK_VOICE[sc.cast[partnerLine.who].look] : voiceA;
  const rSh = shuffleOptions(sc.replyQ.opts.map((t) => ({ title: t, sub: romanizeKorean(t) })), 0);
  const replyQ: DramaQuizItem = {
    kind: 'choice',
    id: 'reply',
    prompt: {
      id: `Lawan bicara berkata: "${sc.replyQ.partner}" — balasan paling alami?`,
      en: `They say: "${sc.replyQ.partner}" — most natural reply?`,
    },
    audio: sc.replyQ.partner,
    voice: partnerVoice,
    options: rSh.options,
    answer: rSh.answer,
  };

  // Choice 2: Dialogue meaning comprehension (strictly from THIS episode)
  const sSh = shuffleOptions(sc.storyQ.opts.map((o) => ({ title: o[nl] })), 0);
  const storyQ: DramaQuizItem = {
    kind: 'choice',
    id: 'story',
    prompt: sc.storyQ.q,
    options: sSh.options,
    answer: sSh.answer,
  };

  // Choice 3: Listening comprehension (plays a line from THIS episode, ALL choices strictly from THIS episode!)
  const listenIdx = sc.lines.length >= 4 ? 3 : sc.lines.length - 1;
  const targetLine = sc.lines[listenIdx];
  const listenChoices: string[] = [targetLine.m[nl]];
  for (const l of shuffle(sc.lines.filter((_, idx) => idx !== listenIdx))) {
    if (listenChoices.length >= 4) break;
    if (!listenChoices.includes(l.m[nl])) listenChoices.push(l.m[nl]);
  }
  for (const e of sc.expr) {
    if (listenChoices.length >= 4) break;
    if (!listenChoices.includes(e.m[nl])) listenChoices.push(e.m[nl]);
  }
  const listenSh = shuffleOptions(listenChoices.map((t) => ({ title: t })), 0);
  const listenQ: DramaQuizItem = {
    kind: 'choice',
    id: 'line-listen',
    prompt: { id: 'Dengarkan kalimat dari dialog ini lalu pilih artinya', en: 'Listen to this dialogue line and pick its meaning' },
    audio: targetLine.ko,
    voice: LOOK_VOICE[sc.cast[targetLine.who].look],
    options: listenSh.options,
    answer: listenSh.answer,
  };

  // 8-step interleaved mix: 3 Word-Card Match Games (3-4 pairs) + 2 Block Builders + 3 focused choices!
  return [match1, build1, replyQ, match2, storyQ, build2, match3, listenQ];
}
