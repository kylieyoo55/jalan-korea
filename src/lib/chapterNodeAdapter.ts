// Data normalizer/adapter: converts BOTH basic Hangul chapters (Ch. 1–2)
// and standard chapters (Ch. 3–150) into a single ChapterNodeData schema
// consumed by the unified UnifiedNodeMap component, enforcing chapter unlock rules.
import { stepLabelFor, stepSubFor } from '../data/courses';
import { STEP_NAMES, type ChapterNodeData, type ChapterNodeIcon, type ChapterNodeItem, type NL, type NodeProgressEntry, type Track } from '../types';
import { CHAPTER_NODES } from './quizEngine';

export type BuildChapterNodeDataParams = {
  track: Track;
  chapterNum: number;
  chapterHook: string;
  nl: NL;
  chapterStepsDone: number;
  nodeProgressMap?: Record<number, NodeProgressEntry>;
  claimedChests: string[];
  unlockedChapter: number;
  isAdmin: boolean;
};

const CHAPTER_CHEST_BONUS_XP = 50;

export function buildChapterNodeData({
  track,
  chapterNum,
  chapterHook,
  nl,
  chapterStepsDone,
  nodeProgressMap,
  claimedChests,
  unlockedChapter,
  isAdmin,
}: BuildChapterNodeDataParams): ChapterNodeData {
  const chapterKey = `${track}:${chapterNum}`;
  // Data-layer normalization only: UI component never branches on chapter type.
  const isBasicHangul = chapterNum <= 2;
  const isFutureChapter = !isAdmin && chapterNum > unlockedChapter;
  const activeStopIndex = isFutureChapter
    ? 0
    : chapterStepsDone < 6
      ? chapterStepsDone
      : 6;

  const nodes: ChapterNodeItem[] = CHAPTER_NODES.map((nodeSpec, i) => {
    const totalSessions = isBasicHangul ? 1 : nodeSpec.sessions;
    const storedDone = nodeProgressMap?.[i]?.completedSessions ?? 0;
    const isDone = i < chapterStepsDone || storedDone >= totalSessions;
    const completedSessions = isDone ? totalSessions : Math.min(totalSessions, storedDone);
    const progress = totalSessions > 0 ? Math.max(0, Math.min(1, completedSessions / totalSessions)) : 0;
    const isCurrent = i === activeStopIndex;

    // 3-tier chapter unlock policy:
    // 1. Admin: ALL chapters (1..150) and ALL nodes (1..6) unlocked.
    // 2. Future chapter (> unlockedChapter): ONLY Node 1 (index 0) unlocked; Nodes 2–6 locked.
    // 3. Current/past chapter (<= unlockedChapter): sequential unlock up to completed + next node.
    const isLocked = isAdmin
      ? false
      : isFutureChapter
        ? i !== 0
        : i > chapterStepsDone;

    const title = stepLabelFor(chapterNum, i, nl) || nodeSpec.title[nl] || STEP_NAMES[i][nl];
    const baseSub = isBasicHangul
      ? (stepSubFor(chapterNum, i, nl) || chapterHook)
      : nodeSpec.sub[nl];
    const sessionUnit = nl === 'id' ? 'sesi' : totalSessions > 1 ? 'sessions' : 'session';
    const subtitle = `${baseSub} · ${totalSessions} ${sessionUnit}`;
    const icon: ChapterNodeIcon = nodeSpec.icon;

    return {
      index: i,
      id: `${chapterKey}:${nodeSpec.type}`,
      icon,
      title,
      subtitle,
      completedSessions,
      totalSessions,
      progress,
      isDone,
      isCurrent,
      isLocked,
    };
  });

  const completedSessions = nodes.reduce((acc, n) => acc + n.completedSessions, 0);
  const totalSessions = nodes.reduce((acc, n) => acc + n.totalSessions, 0);
  const isClaimed = claimedChests.includes(chapterKey);
  const isUnlocked = isFutureChapter ? false : chapterStepsDone >= 6;
  const nextNodeIdx = isFutureChapter ? 0 : Math.min(5, Math.max(0, chapterStepsDone));
  const nextNodeTitle = nodes[nextNodeIdx]?.title ?? `Node ${nextNodeIdx + 1}`;

  return {
    track,
    chapterNum,
    chapterKey,
    nodes,
    rewardChest: {
      bonusXp: CHAPTER_CHEST_BONUS_XP,
      isUnlocked,
      isClaimed,
      isReady: isUnlocked && !isClaimed,
    },
    completedSessions,
    totalSessions,
    activeStopIndex,
    nextNodeTitle,
    isFutureChapter,
    isAdmin,
  };
}
