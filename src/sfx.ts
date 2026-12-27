// Short sound effects for answers and results (same feel as Momoring).
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const FILES = {
  click: require('../assets/sfx/click-quiet.wav'),
  correct: require('../assets/sfx/correct.wav'),
  wrong: require('../assets/sfx/wrong.wav'),
  complete: require('../assets/sfx/complete.wav'),
  perfect: require('../assets/sfx/perfect.wav'),
  fail: require('../assets/sfx/fail.wav'),
};
export type Sfx = keyof typeof FILES;

const players: Partial<Record<Sfx, AudioPlayer>> = {};
let ready = false;

export function initAudio() {
  if (ready) return;
  ready = true;
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

function player(k: Sfx): AudioPlayer {
  initAudio();
  return (players[k] ??= createAudioPlayer(FILES[k]));
}

export function playSfx(k: Sfx, on: boolean) {
  if (!on) return;
  try {
    const p = player(k);
    p.seekTo(0).catch(() => {});
    p.play();
  } catch { /* ignore */ }
}

export function preloadSfx() {
  (Object.keys(FILES) as Sfx[]).forEach((k) => {
    try { player(k); } catch { /* ignore */ }
  });
}
