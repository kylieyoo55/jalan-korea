// Zero-Duplication 6-Node Multi-Session Quiz Engine for Jalan Korea.
// Enforces:
// 1. 6-Node Chapter Structure (learn_a, practice_a, learn_b, practice_b, review, story)
// 2. Zero-Duplication Shuffle Bag using `${itemId}::${exerciseType}` signatures tracked in `usedInNode`
// 3. No two consecutive exercises share the same ExerciseType
// 4. Forced Mistake Review (`PREVIOUS MISTAKE` queue — must empty before session finishes, accuracy from 1st attempts only)
// 5. Multiple Accepted Answers (`Another possible answer`)
import type { Voice } from '../googleTts';
import { lookupStudioAudio } from './audioBank';
import {
  MEME_SYMBOL_HINT,
  getHydratedChapterContent,
  getWordEmoji,
  normalizeSentence,
} from './chapterContent';
import { shuffle, shuffleOptions } from './shuffle';
import type { Chapter, NL, Word } from '../types';
import type {
  ChapterNodeSpec,
  ExerciseType,
  GrammarCard,
  ListenBlankPayload,
  MatchingPairsPayload,
  MemeSentencePayload,
  QuizQuestion,
  SentenceChoicePayload,
  SentenceItem,
  TranslationBlankPayload,
  VocabChoicePayload,
} from '../types/quizEngine';

/** Standard 6-Node Chapter Structure (Ch. 1..150) + Final Lucky Pouch Reward. */
export const CHAPTER_NODES: ChapterNodeSpec[] = [
  {
    index: 0,
    type: 'learn_a',
    icon: 'book_sparkle',
    sessions: 2,
    title: { id: 'Belajar A', en: 'Learn A' },
    sub: { id: 'Kartu Tata Bahasa · Grup A', en: 'Grammar Card · Group A' },
    hasGrammarCard: 'A',
  },
  {
    index: 1,
    type: 'practice_a',
    icon: 'puzzle',
    sessions: 2,
    title: { id: 'Latihan A', en: 'Practice A' },
    sub: { id: 'Dengar & Meme · Grup A', en: 'Listen & Meme · Group A' },
  },
  {
    index: 2,
    type: 'learn_b',
    icon: 'speech',
    sessions: 2,
    title: { id: 'Belajar B', en: 'Learn B' },
    sub: { id: 'Kartu Tata Bahasa · Grup B', en: 'Grammar Card · Group B' },
    hasGrammarCard: 'B',
  },
  {
    index: 3,
    type: 'practice_b',
    icon: 'zap',
    sessions: 2,
    title: { id: 'Latihan B', en: 'Practice B' },
    sub: { id: 'Tantangan & 5 Pasang', en: 'Challenge & 5-Pair Match' },
  },
  {
    index: 4,
    type: 'review',
    icon: 'compass',
    sessions: 2,
    title: { id: 'Ulasan Campur', en: 'Mix Review' },
    sub: { id: 'Bab Ini + 20% Bab Lalu', en: 'Chapter + 20% Prior Ch.' },
  },
  {
    index: 5,
    type: 'story',
    icon: 'clapperboard',
    sessions: 1,
    title: { id: 'K-Drama & Cerita', en: 'K-Drama Story' },
    sub: { id: 'Dialog Nyata & Penutup', en: 'Real-Life Dialogue Finale' },
  },
];

/** Alternates male & female natural voices across consecutive questions. */
const ALTERNATING_VOICES: Voice[] = ['f1', 'm1', 'f2', 'm2', 'f3', 'm3'];
export function voiceForIndex(idx: number): Voice {
  return ALTERNATING_VOICES[((idx % ALTERNATING_VOICES.length) + ALTERNATING_VOICES.length) % ALTERNATING_VOICES.length];
}

/** Evaluates a submitted sentence against canonical + acceptedAnswers (`Another possible answer`). */
export function evaluateSentenceAnswer(
  submitted: string,
  canonical: string,
  acceptedAnswers?: string[],
): { ok: boolean; isAlternative: boolean; canonical: string } {
  const subNorm = normalizeSentence(submitted);
  const canNorm = normalizeSentence(canonical);
  if (subNorm === canNorm) {
    return { ok: true, isAlternative: false, canonical };
  }
  if (acceptedAnswers && acceptedAnswers.length > 0) {
    for (const alt of acceptedAnswers) {
      if (normalizeSentence(alt) === subNorm) {
        return { ok: true, isAlternative: true, canonical };
      }
    }
  }
  return { ok: false, isAlternative: false, canonical };
}

/* ---------- Exercise Builders (6 Core Types) ---------- */

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'am', 'are', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'it', 'be',
  'di', 'ke', 'dari', 'yang', 'dan', 'atau', 'ini', 'itu', 'ada',
]);

function buildTranslationBlank(
  s: SentenceItem,
  nl: NL,
  allSentences: SentenceItem[],
): QuizQuestion {
  const full = nl === 'id' ? s.idText : s.en;
  const rawTokens = full.trim().split(/\s+/).filter(Boolean);
  const cleanedTokens = rawTokens.map((t) => t.replace(/^["'“”‘’(]+|[.,?!:;"'“”‘’)]+$/g, ''));

  // Pick 1–2 meaningful target words to blank out
  const candidateIdxs = cleanedTokens
    .map((tok, idx) => ({ tok, idx, score: (STOP_WORDS.has(tok.toLowerCase()) ? 0 : 10) + tok.length }))
    .filter((x) => x.tok.length >= 2)
    .sort((a, b) => b.score - a.score);

  const blankCount = rawTokens.length >= 5 ? 2 : 1;
  const pickedIdxs = candidateIdxs
    .slice(0, blankCount)
    .map((x) => x.idx)
    .sort((a, b) => a - b);

  if (pickedIdxs.length === 0 && rawTokens.length > 0) {
    pickedIdxs.push(rawTokens.length - 1);
  }

  const pickedSet = new Set(pickedIdxs);
  const parts: (string | null)[] = [];
  const blankAnswers: string[] = [];
  let buf: string[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    if (pickedSet.has(i)) {
      if (buf.length) {
        parts.push(buf.join(' '));
        buf = [];
      }
      parts.push(null);
      blankAnswers.push(cleanedTokens[i] || rawTokens[i]);
    } else {
      buf.push(rawTokens[i]);
    }
  }
  if (buf.length) parts.push(buf.join(' '));

  // Build distractor translation words from other sentences
  const answerSet = new Set(blankAnswers.map((a) => a.toLowerCase()));
  const distractorWords: string[] = [];
  for (const other of shuffle(allSentences)) {
    const oText = nl === 'id' ? other.idText : other.en;
    for (const w of oText.split(/\s+/)) {
      const cw = w.replace(/^["'“”‘’(]+|[.,?!:;"'“”‘’)]+$/g, '');
      if (
        cw.length >= 3 &&
        !STOP_WORDS.has(cw.toLowerCase()) &&
        !answerSet.has(cw.toLowerCase()) &&
        !distractorWords.some((x) => x.toLowerCase() === cw.toLowerCase())
      ) {
        distractorWords.push(cw);
        if (distractorWords.length >= 3) break;
      }
    }
    if (distractorWords.length >= 3) break;
  }

  const payload: TranslationBlankPayload = {
    sentenceKo: s.ko,
    romanization: s.romanization,
    audioUrl: s.audioUrl,
    parts,
    blankAnswers,
    fullTranslation: full,
    blocks: shuffle([...blankAnswers, ...distractorWords.slice(0, 3)]),
  };

  return {
    signature: `${s.id}::translation_blank`,
    itemId: s.id,
    type: 'translation_blank',
    payload,
  };
}

function buildVocabChoice(
  w: Word,
  mode: 'audio' | 'picture',
  nl: NL,
  wordPool: Word[],
  wordIdx: number,
): QuizQuestion {
  const type: ExerciseType = mode === 'picture' ? 'vocab_picture' : 'vocab_choice';
  const distractors = shuffle(wordPool.filter((x) => x.ko !== w.ko && x.m[nl] !== w.m[nl])).slice(0, 3);
  const rawOptions = [w, ...distractors].map((item, i) => ({
    label: mode === 'picture' ? item.ko : item.m[nl],
    sub: mode === 'picture' ? item.rom : undefined,
    ko: item.ko,
    isCorrect: i === 0,
  }));
  const sh = shuffleOptions(rawOptions, 0);
  const audioUrl = lookupStudioAudio(w.ko, wordIdx % 2 === 0 ? 'female' : 'male') ?? undefined;

  const payload: VocabChoicePayload = {
    mode,
    ko: w.ko,
    romanization: w.rom,
    meaning: w.m[nl],
    emoji: mode === 'picture' ? getWordEmoji(w, wordIdx) : undefined,
    pos: w.pos[nl],
    audioUrl,
    options: sh.options,
    correctIndex: sh.answer,
    wordId: w.id,
  };

  return {
    signature: `${w.id}::${type}`,
    itemId: w.id,
    type,
    payload,
  };
}

function buildListenBlank(
  s: SentenceItem,
  nl: NL,
  defaultShowRom: boolean,
): QuizQuestion {
  const blocks = s.blocks.length >= 2 ? s.blocks : [s.ko];
  const targetSet = new Set(s.blankTargets.slice(0, Math.min(3, blocks.length)));

  const parts: (string | null)[] = [];
  const blankAnswers: string[] = [];
  let buf: string[] = [];

  for (const tok of blocks) {
    if (targetSet.has(tok) && blankAnswers.length < 3) {
      if (buf.length) {
        parts.push(buf.join(' '));
        buf = [];
      }
      parts.push(null);
      blankAnswers.push(tok);
    } else {
      buf.push(tok);
    }
  }
  if (buf.length) parts.push(buf.join(' '));

  // Ensure at least 2 blanks whenever sentence has >= 2 blocks
  if (blankAnswers.length < Math.min(2, blocks.length)) {
    parts.length = 0;
    blankAnswers.length = 0;
    const keepFirst = blocks.length >= 3;
    if (keepFirst) parts.push(blocks[0]);
    for (let i = keepFirst ? 1 : 0; i < blocks.length; i++) {
      if (blankAnswers.length < 3) {
        parts.push(null);
        blankAnswers.push(blocks[i]);
      } else {
        parts.push(blocks[i]);
      }
    }
  }

  const ansNorm = new Set(blankAnswers.map(normalizeSentence));
  const distractors = s.distractors.filter((d) => !ansNorm.has(normalizeSentence(d))).slice(0, 3);

  const payload: ListenBlankPayload = {
    fullKo: s.ko,
    romanization: s.romanization,
    translation: nl === 'id' ? s.idText : s.en,
    audioUrl: s.audioUrl,
    parts,
    blankAnswers,
    blocks: shuffle([...blankAnswers, ...distractors]),
    acceptedAnswers: s.acceptedAnswers,
    defaultShowRom,
  };

  return {
    signature: `${s.id}::listen_blank`,
    itemId: s.id,
    type: 'listen_blank',
    payload,
  };
}

function buildSentenceChoice(
  s: SentenceItem,
  nl: NL,
  allSentences: SentenceItem[],
): QuizQuestion {
  const distractors = shuffle(
    allSentences.filter((x) => normalizeSentence(x.ko) !== normalizeSentence(s.ko)),
  ).slice(0, 3);
  const rawOptions = [s, ...distractors].map((item, i) => ({
    ko: item.ko,
    rom: item.romanization,
    isCorrect: i === 0,
  }));
  const sh = shuffleOptions(rawOptions, 0);

  const payload: SentenceChoicePayload = {
    translationPrompt: nl === 'id' ? s.idText : s.en,
    correctKo: s.ko,
    correctRom: s.romanization,
    audioUrl: s.audioUrl,
    options: sh.options,
    correctIndex: sh.answer,
  };

  return {
    signature: `${s.id}::sentence_choice`,
    itemId: s.id,
    type: 'sentence_choice',
    payload,
  };
}

function buildMatchingPairs(
  words: Word[],
  nl: NL,
  signatureSeed: string,
): QuizQuestion {
  const unique: Word[] = [];
  const seen = new Set<string>();
  for (const w of shuffle(words)) {
    if (seen.has(w.ko)) continue;
    seen.add(w.ko);
    unique.push(w);
    if (unique.length >= 5) break;
  }

  const payload: MatchingPairsPayload = {
    pairs: unique.map((w, idx) => ({
      id: w.id,
      ko: w.ko,
      romanization: w.rom,
      meaning: w.m[nl],
      audioUrl: lookupStudioAudio(w.ko, idx % 2 === 0 ? 'female' : 'male') ?? undefined,
    })),
  };

  return {
    signature: `${signatureSeed}::matching_pairs`,
    itemId: signatureSeed,
    type: 'matching_pairs',
    payload,
  };
}

function buildMemeSentence(s: SentenceItem, nl: NL): QuizQuestion {
  const answerBlocks = s.blocks.length >= 2 ? s.blocks : [s.ko];
  const ansNorm = new Set(answerBlocks.map(normalizeSentence));
  const distractors = s.distractors.filter((d) => !ansNorm.has(normalizeSentence(d))).slice(0, 2);
  const sym = s.memeSymbol ?? '=';

  const payload: MemeSentencePayload = {
    promptTranslation: nl === 'id' ? s.idText : s.en,
    fullKo: s.ko,
    romanization: s.romanization,
    audioUrl: s.audioUrl,
    memeImageUrl: s.memeImageUrl,
    memeAssetKey: s.memeAssetKey ?? 'meme_talking_chat',
    memeSymbol: sym,
    memeCaption: s.memeCaption ?? MEME_SYMBOL_HINT[sym],
    answerBlocks,
    blocks: shuffle([...answerBlocks, ...distractors]),
    acceptedAnswers: s.acceptedAnswers,
  };

  return {
    signature: `${s.id}::meme_sentence`,
    itemId: s.id,
    type: 'meme_sentence',
    payload,
  };
}

/** Orders meme candidates by semantic match strength descending and drops unmatched neutral sentences (score < 3). */
function buildPrioritizedMemeBag(sentences: SentenceItem[], nl: NL): QuizQuestion[] {
  const matched = shuffle(sentences).filter((s) => (s.memeMatchScore ?? 1) >= 3);
  matched.sort((a, b) => (b.memeMatchScore ?? 1) - (a.memeMatchScore ?? 1));
  return matched.map((s) => buildMemeSentence(s, nl));
}

function questionNormKo(q: QuizQuestion): string {
  switch (q.type) {
    case 'vocab_picture':
    case 'vocab_choice':
      return normalizeSentence((q.payload as VocabChoicePayload).ko);
    case 'translation_blank':
      return normalizeSentence((q.payload as TranslationBlankPayload).sentenceKo);
    case 'listen_blank':
      return normalizeSentence((q.payload as ListenBlankPayload).fullKo);
    case 'sentence_choice':
      return normalizeSentence((q.payload as SentenceChoicePayload).correctKo);
    case 'meme_sentence':
      return normalizeSentence((q.payload as MemeSentencePayload).fullKo);
    case 'matching_pairs':
      return '';
  }
}

/**
 * Arranges selected questions so that:
 * 1. No two consecutive questions have the same `ExerciseType` (whenever mathematically possible).
 * 2. Avoids placing the same `itemId` or normalized Korean text back-to-back.
 * 3. Any `matching_pairs` question is placed at the very end as the session wrap-up.
 * 4. `meme_sentence` questions are spaced into the middle as dopamine breaks.
 * 5. Alternating voice indices are assigned to every question.
 */
export function orderWithoutAdjacentRepeats(selected: QuizQuestion[]): QuizQuestion[] {
  const matchItems = selected.filter((q) => q.type === 'matching_pairs');
  const pool = shuffle(selected.filter((q) => q.type !== 'matching_pairs'));

  // Greedy max-count-first non-adjacent interleaving (guarantees zero adjacent duplicates whenever maxFreq <= ceil(n/2))
  const byType = new Map<ExerciseType, QuizQuestion[]>();
  for (const q of pool) {
    const arr = byType.get(q.type) ?? [];
    arr.push(q);
    byType.set(q.type, arr);
  }

  const ordered: QuizQuestion[] = [];
  let prevType: ExerciseType | null = null;
  let prevItemId: string | null = null;
  let prevKoNorm = '';

  const isDiffItem = (q: QuizQuestion) => {
    const ko = questionNormKo(q);
    return q.itemId !== prevItemId && (!ko || ko !== prevKoNorm);
  };

  while (ordered.length < pool.length) {
    const entries = [...byType.entries()]
      .filter(([, arr]) => arr.length > 0)
      .sort((a, b) => b[1].length - a[1].length);
    if (entries.length === 0) break;

    let pickEntry = entries.find(
      ([type, arr]) =>
        type !== prevType &&
        !(ordered.length === 0 && type === 'meme_sentence' && entries.length > 1) &&
        arr.some(isDiffItem),
    );
    let qIdx = pickEntry ? pickEntry[1].findIndex(isDiffItem) : -1;

    if (!pickEntry) {
      pickEntry = entries.find(([type, arr]) => type !== prevType && arr.some(isDiffItem));
      qIdx = pickEntry ? pickEntry[1].findIndex(isDiffItem) : -1;
    }
    if (!pickEntry) {
      pickEntry = entries.find(
        ([type]) => type !== prevType && !(ordered.length === 0 && type === 'meme_sentence' && entries.length > 1),
      );
      qIdx = 0;
    }
    if (!pickEntry) {
      pickEntry = entries.find(([type]) => type !== prevType) ?? entries[0];
      qIdx = 0;
    }

    const [nextQ] = pickEntry[1].splice(qIdx < 0 ? 0 : qIdx, 1);
    ordered.push(nextQ);
    prevType = nextQ.type;
    prevItemId = nextQ.itemId;
    prevKoNorm = questionNormKo(nextQ);
  }

  // Append matching_pairs at the end of the session (check boundary against previous item)
  const finalList = [...ordered, ...matchItems];
  return finalList.map((q, idx) => ({ ...q, voiceIndex: idx }));
}

/* ---------- Shuffle Bag Node Session Builder ---------- */

export interface BuildSessionArgs {
  ch: Chapter;
  prevCh?: Chapter | null;
  prevCh2?: Chapter | null;
  nodeIndex: number; // 0..5
  sessionIndex: number; // 0 or 1
  nl: NL;
  /** Signatures already used across the chapter (or recent node replay) — NEVER re-issued! */
  usedInNode: Set<string>;
}

export interface BuiltNodeSession {
  node: ChapterNodeSpec;
  sessionIndex: number;
  grammarCard?: GrammarCard;
  questions: QuizQuestion[];
  /** True for Node 6 (`story`) which starts with the interactive dialogue/K-Drama finale */
  hasStoryDialogue: boolean;
}

/**
 * Builds a single 4-minute session (5–9 questions) for any of the 6 chapter nodes.
 * Strictly enforces:
 * - Zero duplicate signatures across sessions & nodes (`usedInNode` carries chapter-wide seen signatures)
 * - Unique `itemId` and normalized Korean text within each session whenever pool permits
 * - 1 Grammar Mini Card at the start of `learn_a` and `learn_b` (Session 1/2 only)
 * - 20%+ previous chapter words/sentences mixed into `review` (and clean overflow for thin chapters)
 * - Distinct 5-pair `matching_pairs` wrap-ups (no identical 5-word set repeated across nodes)
 * - No two consecutive exercises share the same ExerciseType
 */
export function buildNodeSession({
  ch,
  prevCh,
  prevCh2,
  nodeIndex,
  sessionIndex,
  nl,
  usedInNode,
}: BuildSessionArgs): BuiltNodeSession {
  const node = CHAPTER_NODES[Math.max(0, Math.min(CHAPTER_NODES.length - 1, nodeIndex))];
  const content = getHydratedChapterContent(ch);
  const prevContent = prevCh && prevCh.num >= 3 ? getHydratedChapterContent(prevCh) : null;
  const prevContent2 = prevCh2 && prevCh2.num >= 3 ? getHydratedChapterContent(prevCh2) : null;

  const allChapterWords = [...content.wordsA, ...content.wordsB];
  const allChapterSentences = [...content.sentencesA, ...content.sentencesB];
  const prevWords = prevContent ? [...prevContent.wordsA, ...prevContent.wordsB] : [];
  const prevSents = prevContent ? [...prevContent.sentencesA, ...prevContent.sentencesB] : [];
  const prev2Words = prevContent2 ? [...prevContent2.wordsA, ...prevContent2.wordsB] : [];
  const prev2Sents = prevContent2 ? [...prevContent2.sentencesA, ...prevContent2.sentencesB] : [];

  const allSearchSentences = [
    ...allChapterSentences,
    ...prevSents,
    ...prev2Sents,
  ];
  const allSearchWords = [
    ...allChapterWords,
    ...prevWords,
    ...prev2Words,
  ];

  const chosen: QuizQuestion[] = [];
  const pickedSigs = new Set<string>(usedInNode);
  const pickedItemsInSession = new Set<string>();
  const pickedKoInSession = new Set<string>();

  const tryPick = (q: QuizQuestion, allowSameItem: boolean): boolean => {
    if (pickedSigs.has(q.signature)) return false;
    const koNorm = questionNormKo(q);
    if (!allowSameItem) {
      if (pickedItemsInSession.has(q.itemId)) return false;
      if (koNorm !== '' && pickedKoInSession.has(koNorm)) return false;
    }
    pickedSigs.add(q.signature);
    pickedItemsInSession.add(q.itemId);
    if (koNorm !== '') pickedKoInSession.add(koNorm);
    chosen.push(q);
    return true;
  };

  /** Shuffle-bag draw: picks up to `count` unused questions, skipping seen signatures and (by default) duplicate items/text in-session. */
  const drawFromBag = (candidates: QuizQuestion[], count: number, allowSameItem = false): number => {
    let added = 0;
    for (const q of shuffle(candidates)) {
      if (added >= count) break;
      if (tryPick(q, allowSameItem)) added++;
    }
    return added;
  };

  /** Priority-ordered draw (used for meme_sentence so strongest semantic matches are picked first). */
  const drawOrderedFromBag = (candidates: QuizQuestion[], count: number, allowSameItem = false): number => {
    let added = 0;
    for (const q of candidates) {
      if (added >= count) break;
      if (tryPick(q, allowSameItem)) added++;
    }
    return added;
  };

  // Build prior-chapter pools once (for `review` 20%+ mixing and clean non-repeating overflow)
  const buildPoolsFor = (words: Word[], sents: SentenceItem[], idxOffset: number) => {
    const vocBag = [
      ...words.map((w, idx) => buildVocabChoice(w, idx % 2 === 0 ? 'picture' : 'audio', nl, allSearchWords, idx + idxOffset)),
      ...words.map((w, idx) => buildVocabChoice(w, idx % 2 === 0 ? 'audio' : 'picture', nl, allSearchWords, idx + idxOffset + 1)),
    ];
    const sentBag = [
      ...sents.map((s) => buildTranslationBlank(s, nl, allSearchSentences)),
      ...sents.map((s) => buildSentenceChoice(s, nl, allSearchSentences)),
      ...sents.map((s) => buildListenBlank(s, nl, false)),
      ...buildPrioritizedMemeBag(sents, nl),
    ];
    return { vocBag, sentBag };
  };

  const prev1Pools = prevContent ? buildPoolsFor(prevWords, prevSents, 10) : { vocBag: [], sentBag: [] };
  const prev2Pools = prevContent2 ? buildPoolsFor(prev2Words, prev2Sents, 20) : { vocBag: [], sentBag: [] };
  const prevVocBag = [...prev1Pools.vocBag, ...prev2Pools.vocBag];
  const prevSentBag = [...prev1Pools.sentBag, ...prev2Pools.sentBag];
  const prevAllPool = [...prevSentBag, ...prevVocBag];

  const drawBalanced = (candidates: QuizQuestion[], count: number, maxPerType: number, allowSameItem: boolean): number => {
    const typeCounts = new Map<ExerciseType, number>();
    for (const q of chosen) typeCounts.set(q.type, (typeCounts.get(q.type) ?? 0) + 1);
    let added = 0;
    for (const q of shuffle(candidates)) {
      if (added >= count) break;
      const curCount = typeCounts.get(q.type) ?? 0;
      if (curCount >= maxPerType) continue;
      if (tryPick(q, allowSameItem)) {
        typeCounts.set(q.type, curCount + 1);
        added++;
      }
    }
    return added;
  };

  const cap = (targetCore: number, n: number) => Math.max(0, Math.min(n, targetCore - chosen.length));

  const topUp = (targetCore: number, primaryPools: QuizQuestion[], overflowPools: QuizQuestion[]) => {
    const maxPerType = Math.ceil(targetCore / 2);
    if (chosen.length < targetCore) {
      drawBalanced(primaryPools, targetCore - chosen.length, maxPerType, false);
    }
    if (chosen.length < targetCore && overflowPools.length > 0) {
      drawBalanced(overflowPools, targetCore - chosen.length, maxPerType, false);
    }
    if (chosen.length < targetCore) {
      drawBalanced(primaryPools, targetCore - chosen.length, targetCore, false);
    }
    if (chosen.length < targetCore && overflowPools.length > 0) {
      drawBalanced(overflowPools, targetCore - chosen.length, targetCore, false);
    }
    if (chosen.length < targetCore) {
      drawBalanced([...primaryPools, ...overflowPools], targetCore - chosen.length, maxPerType, true);
    }
    if (chosen.length < targetCore) {
      drawFromBag([...primaryPools, ...overflowPools], targetCore - chosen.length, true);
    }
  };

  let grammarCard: GrammarCard | undefined;
  let hasStoryDialogue = false;

  switch (node.type) {
    case 'learn_a': {
      // Grammar Mini Card A (shown once on Session 1/2 only)
      grammarCard = sessionIndex === 0 ? content.grammarA : undefined;
      const wA = content.wordsA;
      const sA = content.sentencesA;

      const picBag = wA.map((w, idx) => buildVocabChoice(w, 'picture', nl, allSearchWords, idx));
      const vocBag = wA.map((w, idx) => buildVocabChoice(w, 'audio', nl, allSearchWords, idx + 1));
      const transBag = sA.map((s) => buildTranslationBlank(s, nl, allSearchSentences));
      const listenBag = sA.map((s) => buildListenBlank(s, nl, true));
      const sentChoiceBag = sA.map((s) => buildSentenceChoice(s, nl, allSearchSentences));
      const memeBag = buildPrioritizedMemeBag(sA, nl);
      const fallbackA = [...picBag, ...vocBag, ...transBag, ...listenBag, ...sentChoiceBag, ...memeBag];

      if (sessionIndex === 0) {
        // S1: 6 core Qs, NO matching
        drawFromBag(picBag, 2);
        drawFromBag(vocBag, 1);
        drawFromBag(listenBag, 1);
        drawFromBag(transBag, 1);
        drawOrderedFromBag(memeBag, 1);
        topUp(6, fallbackA, prevAllPool);
      } else {
        // S2: 6 core Qs + 1 matching_pairs = 7 Qs
        drawFromBag(picBag, 1);
        drawFromBag(vocBag, 1);
        drawFromBag(transBag, 1);
        drawFromBag(sentChoiceBag, 1);
        drawFromBag(listenBag, 1);
        drawOrderedFromBag(memeBag, 1);
        topUp(6, fallbackA, prevAllPool);
        drawFromBag([buildMatchingPairs(wA.length >= 5 ? wA : allChapterWords, nl, 'learn_a_s1')], 1, true);
      }
      break;
    }

    case 'practice_a': {
      // Group A intensive drill (Ch.4+: S1 8 Qs, S2 7+1 matching; Ch.3: S1 6 Qs, S2 6+1 matching)
      const wA = content.wordsA;
      const sA = content.sentencesA;

      const listenBag = sA.map((s) => buildListenBlank(s, nl, true));
      const transBag = sA.map((s) => buildTranslationBlank(s, nl, allSearchSentences));
      const sentChoiceBag = sA.map((s) => buildSentenceChoice(s, nl, allSearchSentences));
      const memeBag = buildPrioritizedMemeBag(sA, nl);
      const vocBag = wA.map((w, idx) => buildVocabChoice(w, 'audio', nl, allSearchWords, idx));
      const picBag = wA.map((w, idx) => buildVocabChoice(w, 'picture', nl, allSearchWords, idx + 2));
      const fallbackPA = [...listenBag, ...transBag, ...sentChoiceBag, ...vocBag, ...picBag, ...memeBag];

      const targetCore = prevContent ? (sessionIndex === 0 ? 8 : 7) : 6;

      if (sessionIndex === 0) {
        drawFromBag(listenBag, cap(targetCore, 2));
        drawFromBag(transBag, cap(targetCore, prevContent ? 2 : 1));
        drawOrderedFromBag(memeBag, cap(targetCore, 1));
        drawFromBag(sentChoiceBag, cap(targetCore, 1));
        drawFromBag(vocBag, cap(targetCore, 1));
        drawFromBag(picBag, cap(targetCore, 1));
        topUp(targetCore, fallbackPA, prevAllPool);
      } else {
        drawFromBag(transBag, cap(targetCore, 2));
        drawFromBag(listenBag, cap(targetCore, prevContent ? 2 : 1));
        drawFromBag(sentChoiceBag, cap(targetCore, 1));
        drawOrderedFromBag(memeBag, cap(targetCore, 1));
        drawFromBag(vocBag, cap(targetCore, 1));
        topUp(targetCore, fallbackPA, prevAllPool);
        const mixWordsPA = prevContent
          ? [...shuffle(wA).slice(0, 3), ...shuffle(prevWords).slice(0, 2)]
          : [...shuffle(wA).slice(0, 3), ...shuffle(content.wordsB).slice(0, 2)];
        drawFromBag([buildMatchingPairs(mixWordsPA, nl, 'practice_a_s1')], 1, true);
      }
      break;
    }

    case 'learn_b': {
      // Grammar Mini Card B (shown once on Session 1/2 only)
      grammarCard = sessionIndex === 0 ? content.grammarB : undefined;
      const wB = content.wordsB;
      const sB = content.sentencesB;

      const picBag = wB.map((w, idx) => buildVocabChoice(w, 'picture', nl, allSearchWords, idx + 5));
      const vocBag = wB.map((w, idx) => buildVocabChoice(w, 'audio', nl, allSearchWords, idx + 6));
      const transBag = sB.map((s) => buildTranslationBlank(s, nl, allSearchSentences));
      const listenBag = sB.map((s) => buildListenBlank(s, nl, true));
      const sentChoiceBag = sB.map((s) => buildSentenceChoice(s, nl, allSearchSentences));
      const memeBag = buildPrioritizedMemeBag(sB, nl);
      const fallbackB = [...picBag, ...vocBag, ...transBag, ...listenBag, ...sentChoiceBag, ...memeBag];

      if (sessionIndex === 0) {
        // S1: 6 core Qs, NO matching
        drawFromBag(picBag, 2);
        drawFromBag(vocBag, 1);
        drawFromBag(listenBag, 1);
        drawFromBag(transBag, 1);
        drawOrderedFromBag(memeBag, 1);
        topUp(6, fallbackB, prevAllPool);
      } else {
        // S2: 6 core Qs + 1 matching_pairs = 7 Qs
        drawFromBag(picBag, 1);
        drawFromBag(vocBag, 1);
        drawFromBag(transBag, 1);
        drawFromBag(sentChoiceBag, 1);
        drawFromBag(listenBag, 1);
        drawOrderedFromBag(memeBag, 1);
        topUp(6, fallbackB, prevAllPool);
        drawFromBag([buildMatchingPairs(wB.length >= 5 ? wB : allChapterWords, nl, 'learn_b_s1')], 1, true);
      }
      break;
    }

    case 'practice_b': {
      // Higher-difficulty Group B drill (romanization OFF by default in listen_blank)
      const wB = content.wordsB;
      const sB = content.sentencesB;

      const listenBag = sB.map((s) => buildListenBlank(s, nl, false));
      const transBag = sB.map((s) => buildTranslationBlank(s, nl, allSearchSentences));
      const sentChoiceBag = sB.map((s) => buildSentenceChoice(s, nl, allSearchSentences));
      const memeBag = buildPrioritizedMemeBag(sB, nl);
      const vocBag = wB.map((w, idx) => buildVocabChoice(w, 'audio', nl, allSearchWords, idx + 5));
      const picBag = wB.map((w, idx) => buildVocabChoice(w, 'picture', nl, allSearchWords, idx + 7));
      const fallbackPB = [...listenBag, ...transBag, ...sentChoiceBag, ...vocBag, ...picBag, ...memeBag];

      const targetCore = prevContent ? (sessionIndex === 0 ? 8 : 7) : 6;

      if (sessionIndex === 0) {
        drawFromBag(listenBag, cap(targetCore, 2));
        drawFromBag(transBag, cap(targetCore, prevContent ? 2 : 1));
        drawOrderedFromBag(memeBag, cap(targetCore, 1));
        drawFromBag(sentChoiceBag, cap(targetCore, 1));
        drawFromBag(vocBag, cap(targetCore, 1));
        drawFromBag(picBag, cap(targetCore, 1));
        topUp(targetCore, fallbackPB, prevAllPool);
      } else {
        drawFromBag(transBag, cap(targetCore, 2));
        drawFromBag(listenBag, cap(targetCore, prevContent ? 2 : 1));
        drawFromBag(sentChoiceBag, cap(targetCore, 1));
        drawOrderedFromBag(memeBag, cap(targetCore, 1));
        drawFromBag(vocBag, cap(targetCore, 1));
        topUp(targetCore, fallbackPB, prevAllPool);
        const mixWordsPB = [...shuffle(wB).slice(0, 3), ...shuffle(content.wordsA).slice(0, 2)];
        drawFromBag([buildMatchingPairs(mixWordsPB, nl, 'practice_b_s1')], 1, true);
      }
      break;
    }

    case 'review': {
      // Full chapter (A + B) + 20%+ previous chapter words/sentences mixed review
      const curListen = allChapterSentences.map((s) => buildListenBlank(s, nl, false));
      const curTrans = allChapterSentences.map((s) => buildTranslationBlank(s, nl, allSearchSentences));
      const curSentChoice = allChapterSentences.map((s) => buildSentenceChoice(s, nl, allSearchSentences));
      const curMeme = buildPrioritizedMemeBag(allChapterSentences, nl);
      const curVoc = [
        ...allChapterWords.map((w, idx) => buildVocabChoice(w, 'audio', nl, allSearchWords, idx)),
        ...allChapterWords.map((w, idx) => buildVocabChoice(w, 'picture', nl, allSearchWords, idx + 1)),
      ];
      const fallbackRev = [...curVoc, ...curListen, ...curTrans, ...curSentChoice, ...curMeme];

      const targetCore = prevContent ? 8 : 5;

      // 33% (3 out of 9 questions) drawn from prior chapter(s) when available (exceeds 20% target)
      if (prevContent) {
        drawFromBag(prevVocBag, 1);
        drawFromBag(prevSentBag, 2);
      }

      drawFromBag(curListen, cap(targetCore, 1));
      drawFromBag(curTrans, cap(targetCore, 1));
      drawFromBag(curSentChoice, cap(targetCore, 1));
      drawOrderedFromBag(curMeme, cap(targetCore, 1));
      drawFromBag(curVoc, cap(targetCore, 1));

      topUp(targetCore, fallbackRev, prevAllPool);

      // Distinct 5-pair matching wrap-ups for S1 vs S2
      const mixPairWords = prevContent
        ? sessionIndex === 0
          ? [...shuffle(content.wordsA).slice(0, 3), ...shuffle(prevWords).slice(0, 2)]
          : [...shuffle(content.wordsB).slice(0, 3), ...shuffle(prev2Words.length ? prev2Words : prevWords).slice(0, 2)]
        : allChapterWords;
      drawFromBag([buildMatchingPairs(mixPairWords, nl, `review_s${sessionIndex}`)], 1, true);
      break;
    }

    case 'story': {
      // Node 6: K-Drama / Real-life dialogue finale (interactive dialogue + 5 contextual wrap-up questions)
      hasStoryDialogue = true;
      const allSents = allChapterSentences;
      const listenBag = allSents.map((s) => buildListenBlank(s, nl, false));
      const transBag = allSents.map((s) => buildTranslationBlank(s, nl, allSearchSentences));
      const sentChoiceBag = allSents.map((s) => buildSentenceChoice(s, nl, allSearchSentences));
      const memeBag = buildPrioritizedMemeBag(allSents, nl);
      const curVoc = [
        ...allChapterWords.map((w, idx) => buildVocabChoice(w, 'audio', nl, allSearchWords, idx)),
        ...allChapterWords.map((w, idx) => buildVocabChoice(w, 'picture', nl, allSearchWords, idx + 1)),
      ];

      drawFromBag(listenBag, 1);
      drawFromBag(transBag, 1);
      drawFromBag(sentChoiceBag, 1);
      drawOrderedFromBag(memeBag, 1);
      topUp(4, [...curVoc, ...listenBag, ...transBag, ...sentChoiceBag, ...memeBag], prevAllPool);

      const storyPairWords = prevContent
        ? [...shuffle(content.wordsA).slice(0, 2), ...shuffle(content.wordsB).slice(0, 2), ...shuffle(prevWords).slice(0, 1)]
        : allChapterWords;
      drawFromBag([buildMatchingPairs(storyPairWords, nl, `story_s${sessionIndex}`)], 1, true);
      break;
    }
  }

  return {
    node,
    sessionIndex,
    grammarCard,
    questions: orderWithoutAdjacentRepeats(chosen),
    hasStoryDialogue,
  };
}

/* ---------- Pure Mistake Queue & Accuracy Reducer ---------- */

export interface QuizSessionState {
  regularQueue: QuizQuestion[];
  mistakeQueue: QuizQuestion[];
  current: QuizQuestion | null;
  completedCount: number;
  totalRegular: number;
  firstAttemptCorrect: number;
  firstAttemptTotal: number;
  combo: number;
  maxCombo: number;
  finished: boolean;
}

export function initQuizSession(questions: QuizQuestion[]): QuizSessionState {
  const [first, ...rest] = questions;
  return {
    regularQueue: rest,
    mistakeQueue: [],
    current: first ?? null,
    completedCount: 0,
    totalRegular: questions.length,
    firstAttemptCorrect: 0,
    firstAttemptTotal: 0,
    combo: 0,
    maxCombo: 0,
    finished: !first,
  };
}

/**
 * Records an answer for the current question and returns the updated state after advancing.
 * - First-attempt accuracy is calculated ONLY from non-`isPreviousMistake` questions.
 * - Wrong answers are immediately pushed onto `mistakeQueue` with `isPreviousMistake: true`.
 * - Session ends ONLY when both `regularQueue` and `mistakeQueue` are completely empty.
 */
export function recordAndAdvanceSession(state: QuizSessionState, ok: boolean): QuizSessionState {
  const cur = state.current;
  if (!cur) return { ...state, finished: true };

  const isFirstAttempt = !cur.isPreviousMistake;
  const firstAttemptTotal = state.firstAttemptTotal + (isFirstAttempt ? 1 : 0);
  const firstAttemptCorrect = state.firstAttemptCorrect + (isFirstAttempt && ok ? 1 : 0);
  const combo = ok ? state.combo + 1 : 0;
  const maxCombo = Math.max(state.maxCombo, combo);

  const nextMistakeQueue = ok
    ? state.mistakeQueue
    : [...state.mistakeQueue, { ...cur, isPreviousMistake: true }];
  const completedCount = state.completedCount + (ok ? 1 : 0);

  let nextCurrent: QuizQuestion | null = null;
  let nextRegularQueue = state.regularQueue;
  let finalMistakeQueue = nextMistakeQueue;

  if (nextRegularQueue.length > 0) {
    [nextCurrent, ...nextRegularQueue] = nextRegularQueue;
  } else if (finalMistakeQueue.length > 0) {
    [nextCurrent, ...finalMistakeQueue] = finalMistakeQueue;
  }

  return {
    regularQueue: nextRegularQueue,
    mistakeQueue: finalMistakeQueue,
    current: nextCurrent,
    completedCount,
    totalRegular: state.totalRegular,
    firstAttemptCorrect,
    firstAttemptTotal,
    combo,
    maxCombo,
    finished: nextCurrent === null,
  };
}

export function computeFirstAttemptAccuracy(state: QuizSessionState): number {
  if (state.firstAttemptTotal <= 0) return 100;
  return Math.round((state.firstAttemptCorrect / state.firstAttemptTotal) * 100);
}
