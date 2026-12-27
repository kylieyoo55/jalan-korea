// Momoring-style Onboarding for Jalan Korea v2.0:
// 1) Native language (Bahasa Indonesia / English) + Name
// 2) Korean Track (General Korean 150 Ch / TOPIK 150 Ch / EPS-TOPIK 150 Ch)
// 3) Starting Level OR Interactive Placement Test (LevelTestScreen)
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bubble, Flag, Stage } from '../art';
import { tr } from '../i18n';
import type { ImgKey } from '../images';
import { useAuth } from '../lib/auth';
import { useNav } from '../nav';
import { playSfx } from '../sfx';
import { useStore, useSubscription } from '../store';
import { C } from '../theme';
import { TRACK_META, type G, type NL, type Track } from '../types';
import { CTA, Card, FlatCTA, Mascot, Option, Progress, RoundIcon, Screen, SpeakerBtn, Tap, sayKorean, st } from '../ui';

function Footer({ children }: { children: React.ReactNode }) {
  const ins = useSafeAreaInsets();
  return <View style={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: Math.max(ins.bottom, 16) }}>{children}</View>;
}

function Header({ title, sub, onBack }: { title: string; sub: string; onBack?: () => void }) {
  return (
    <View style={{ paddingTop: 18, paddingHorizontal: 22, marginBottom: 16 }}>
      {onBack ? (
        <View style={{ position: 'absolute', left: 14, top: 14, zIndex: 2 }}>
          <RoundIcon name="chevron-back" size={34} color={C.skyDark} onPress={onBack} />
        </View>
      ) : null}
      <Text style={[st.h1, onBack ? { paddingHorizontal: 34, fontSize: 22 } : null]}>{title}</Text>
      <Text style={st.h1sub}>{sub}</Text>
    </View>
  );
}

const sel = (on: boolean) => (on ? { borderColor: C.sky, borderWidth: 2.5 } : { borderColor: 'transparent', borderWidth: 2.5 });

/* ---------- Step 1: UI Language (Bahasa Indonesia / English) & Name ---------- */
export function NativeScreen() {
  const { s, set } = useStore();
  const nav = useNav();
  const [nl, setNl] = useState<NL>(s.nl ?? 'id');
  const [name, setName] = useState(s.name);
  const opts: { code: NL; flag: ImgKey; title: string; sub: string }[] = [
    { code: 'id', flag: 'flag_id', title: 'Bahasa Indonesia', sub: 'Penjelasan dalam Bahasa Indonesia' },
    { code: 'en', flag: 'flag_us', title: 'English', sub: 'Explanations in English' },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }} keyboardShouldPersistTaps="handled">
        <Header title={tr('welcomeTitle', nl)} sub={tr('speakTitle', nl)} />
        <Card style={{ marginHorizontal: 22, marginTop: 48 }}>
          <Stage height={148} pop={52}>
            <Mascot k="tiger_main" width={152} style={{ marginBottom: 2 }} />
            <Bubble text="안녕하세요!" style={{ left: 12, top: 8 }} />
            <Bubble text={nl === 'id' ? 'Halo!' : 'Hello!'} style={{ right: 14, top: 8 }} />
          </Stage>
        </Card>
        <View style={{ paddingHorizontal: 22, marginTop: 18 }}>
          {opts.map((o) => (
            <Tap key={o.code} onPress={() => setNl(o.code)} style={{ marginBottom: 12 }}>
              <View style={[st.card, sel(nl === o.code), { flexDirection: 'row', alignItems: 'center', padding: 16 }]}>
                <View style={{ marginRight: 14 }}><Flag k={o.flag} h={26} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18.5, fontWeight: '700', color: C.text }}>{o.title}</Text>
                  <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 2 }}>{o.sub}</Text>
                </View>
                <Ionicons name={nl === o.code ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={nl === o.code ? C.skyDark : C.muted} />
              </View>
            </Tap>
          ))}
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 8, marginBottom: 8 }}>{tr('nameLabel', nl)}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={tr('namePh', nl)}
            placeholderTextColor={C.muted}
            style={[st.card, { paddingHorizontal: 16, height: 50, fontSize: 16, color: C.text }]}
          />
        </View>
      </ScrollView>
      <Footer>
        <FlatCTA
          label={tr('continue', nl)}
          onPress={() => {
            set({ nl, name: name.trim() });
            nav.push({ name: 'track' });
          }}
        />
      </Footer>
    </Screen>
  );
}

/* ---------- Step 2: Choose Korean Track (General 150 / TOPIK 150 / EPS-TOPIK 150) ---------- */
export function TrackScreen() {
  const { s, set } = useStore();
  const { isAdmin } = useAuth();
  const nav = useNav();
  const nl = s.nl;
  const [track, setTrack] = useState<Track>(s.track);
  const cards: { k: Track; icon: ImgKey; tag: string }[] = [
    { k: 'general', icon: 'tiger_main', tag: 'Starter → Master · 5+1 Roadmap' },
    { k: 'topik', icon: 'tiger_study', tag: 'TOPIK I–II · Lv.1 to Lv.6' },
    { k: 'eps', icon: 'tiger_speak', tag: 'EPS-TOPIK · Workplace & E-7-4' },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        <Header title={tr('chooseTrack', nl)} sub={tr('chooseTrackSub', nl)} onBack={nav.back} />
        <View style={{ paddingHorizontal: 22 }}>
          {cards.map((c) => {
            const meta = TRACK_META[c.k];
            const on = track === c.k;
            return (
              <Tap key={c.k} onPress={() => setTrack(c.k)} style={{ marginBottom: 14 }}>
                <View style={[st.card, sel(on), { flexDirection: 'row', alignItems: 'center', padding: 16 }]}>
                  <View style={{ width: 68, height: 68, borderRadius: 18, backgroundColor: C.skySoft, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
                    <Mascot k={c.icon} width={54} bob={false} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: C.text }}>{meta.name[nl]}</Text>
                      {isAdmin ? (
                        <View style={{ backgroundColor: C.skySoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
                          <Text style={{ fontSize: 11, fontWeight: '800', color: C.skyDark }}>{meta.badge}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>{meta.desc[nl]}</Text>
                    <Text style={{ fontSize: 11.5, color: C.skyDark, fontWeight: '600', marginTop: 4 }}>{c.tag}</Text>
                  </View>
                  <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? C.skyDark : C.muted} />
                </View>
              </Tap>
            );
          })}
        </View>
      </ScrollView>
      <Footer>
        <FlatCTA
          label={tr('continue', nl)}
          onPress={() => {
            set({ track });
            nav.push({ name: 'level' });
          }}
        />
      </Footer>
    </Screen>
  );
}

/* ---------- Step 3: Starting Level OR Quick Placement Test ---------- */
export function LevelScreen() {
  const { s, set, setTrackChapter } = useStore();
  const { setSub } = useSubscription();
  const { isAdmin } = useAuth();
  const nav = useNav();
  const nl = s.nl;
  const [ch, setCh] = useState(1);

  const levels: { ch: number; icon: ImgKey; title: string; sub: string }[] = [
    { ch: 1, icon: 'icon_basics', title: tr('startHangul', nl), sub: tr('startHangulSub', nl) },
    { ch: 3, icon: 'icon_elementary', title: nl === 'id' ? `Dasar · Sudah Bisa Hangul${isAdmin ? ' (Bab 3)' : ''}` : `Basic · I Can Read Hangul${isAdmin ? ' (Ch. 3)' : ''}`, sub: tr('startElemSub', nl) },
    { ch: 51, icon: 'icon_intermediate', title: tr('startMid', nl), sub: tr('startMidSub', nl) },
    { ch: 101, icon: 'icon_advanced', title: tr('startAdv', nl), sub: tr('startAdvSub', nl) },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        <Header title={tr('chooseLevel', nl)} sub={tr('chooseLevelSub', nl)} onBack={nav.back} />
        <View style={{ paddingHorizontal: 22 }}>
          {/* Quick Placement Test option (exact Momoring pattern) */}
          <Tap onPress={() => nav.push({ name: 'levelTest' })} style={{ marginBottom: 14 }}>
            <View style={[st.card, { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: C.skySoft, borderWidth: 1.5, borderColor: C.skyPastel }]}>
              <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
                <Mascot k="icon_leveltest" width={34} bob={false} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16.5, fontWeight: '800', color: C.skyDark }}>
                  {nl === 'id' ? 'Tes Penempatan Level (1 Menit)' : 'Find My Level · Quick Placement Test'}
                </Text>
                <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 2 }}>
                  {nl === 'id' ? '6 soal singkat untuk menentukan bab awal terbaikmu' : '6 quick questions to place you at the right chapter'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.skyDark} />
            </View>
          </Tap>

          {levels.map((lv) => {
            const on = ch === lv.ch;
            return (
              <Tap key={lv.ch} onPress={() => setCh(lv.ch)} style={{ marginBottom: 12 }}>
                <View style={[st.card, sel(on), { flexDirection: 'row', alignItems: 'center', padding: 15 }]}>
                  <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: C.skySoft, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
                    <Mascot k={lv.icon} width={38} bob={false} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16.5, fontWeight: '700', color: C.text }}>{lv.title}</Text>
                    <Text style={{ fontSize: 13, color: C.sub, marginTop: 2 }}>{lv.sub}</Text>
                  </View>
                  <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? C.skyDark : C.muted} />
                </View>
              </Tap>
            );
          })}
        </View>
      </ScrollView>
      <Footer>
        <FlatCTA
          label={tr('startLearning', nl)}
          onPress={() => {
            setTrackChapter(s.track, ch);
            setSub({ activeTrack: s.track });
            set({ onboarded: true });
            nav.reset({ name: 'tabs', tab: 'learn' });
          }}
        />
      </Footer>
    </Screen>
  );
}

/* ---------- Step 3b: Interactive 6-Question Placement Test ---------- */
const PLACEMENT_QS: { ko: string; audio: string; q: G; opts: G[]; ans: number }[] = [
  {
    ko: 'ㅏ', audio: '아',
    q: { id: 'Bunyi vokal Hangul ini adalah…', en: 'This Hangul vowel sounds like…' },
    opts: [{ id: 'a', en: 'a' }, { id: 'o', en: 'o' }, { id: 'u', en: 'u' }, { id: 'i', en: 'i' }],
    ans: 0,
  },
  {
    ko: '우유', audio: '우유',
    q: { id: 'Apa arti kata "우유"?', en: 'What does "우유" mean?' },
    opts: [{ id: 'kopi', en: 'coffee' }, { id: 'susu', en: 'milk' }, { id: 'air', en: 'water' }, { id: 'roti', en: 'bread' }],
    ans: 1,
  },
  {
    ko: '커피 하나 주세요.', audio: '커피 하나 주세요.',
    q: { id: 'Apa arti kalimat ini?', en: 'What does this sentence mean?' },
    opts: [
      { id: 'Tolong satu kopi.', en: 'One coffee, please.' },
      { id: 'Kopinya terlalu panas.', en: 'The coffee is too hot.' },
      { id: 'Di mana kafe?', en: 'Where is the café?' },
      { id: 'Berapa harganya?', en: 'How much is it?' },
    ],
    ans: 0,
  },
  {
    ko: '안전모를 꼭 써야 돼요.', audio: '안전모를 꼭 써야 돼요.',
    q: { id: 'Apa maksud "-야 돼요" di sini?', en: 'What does "-야 돼요" mean here?' },
    opts: [
      { id: 'Harus memakai helm keselamatan', en: 'Must wear a safety helmet' },
      { id: 'Boleh melepas helm', en: 'May take off the helmet' },
      { id: 'Ingin membeli helm', en: 'Want to buy a helmet' },
      { id: 'Sudah memakai helm kemarin', en: 'Wore a helmet yesterday' },
    ],
    ans: 0,
  },
  {
    ko: '비가 올 것 같아요.', audio: '비가 올 것 같아요.',
    q: { id: 'Pilih terjemahan paling tepat:', en: 'Choose the best translation:' },
    opts: [
      { id: 'Kemarin hujan deras.', en: 'It rained heavily yesterday.' },
      { id: 'Sepertinya akan turun hujan.', en: 'It looks like it is going to rain.' },
      { id: 'Saya suka hujan.', en: 'I like rain.' },
      { id: 'Jangan keluar saat hujan.', en: 'Do not go out in the rain.' },
    ],
    ans: 1,
  },
  {
    ko: '늦은 바람에 기차를 놓쳤어요.', audio: '늦은 바람에 기차를 놓쳤어요.',
    q: { id: 'Apa nuansa "-는 바람에" dalam kalimat ini?', en: 'What nuance does "-는 바람에" express?' },
    opts: [
      { id: 'Harapan masa depan', en: 'Future hope' },
      { id: 'Penyebab tak terduga dengan hasil negatif', en: 'Unintended cause leading to a negative result' },
      { id: 'Perbandingan dua hal', en: 'Comparing two things' },
      { id: 'Ajakan sopan', en: 'Polite invitation' },
    ],
    ans: 1,
  },
];

export function LevelTestScreen() {
  const { s, set, setTrackChapter } = useStore();
  const { setSub } = useSubscription();
  const nav = useNav();
  const nl = s.nl;
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const done = i >= PLACEMENT_QS.length;

  const placedChapter = score <= 1 ? 1 : score <= 3 ? 3 : score <= 4 ? 51 : 101;
  const placedLabel: G =
    placedChapter === 1
      ? { id: 'Pemula Hangul · Bab 1', en: 'Hangul Starter · Ch. 1' }
      : placedChapter === 3
        ? { id: 'Dasar · Bab 3', en: 'Basic · Ch. 3' }
        : placedChapter === 51
          ? { id: 'Menengah · Bab 51', en: 'Intermediate · Ch. 51' }
          : { id: 'Mahir · Bab 101', en: 'Advanced · Ch. 101' };

  if (done) {
    return (
      <Screen>
        <View style={{ flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center' }}>
          <Mascot k="tiger_main" width={190} />
          <Text style={{ fontSize: 14, fontWeight: '800', color: C.skyDark, marginTop: 18 }}>
            {nl === 'id' ? 'HASIL TES LEVEL' : 'PLACEMENT RESULT'}
          </Text>
          <Text style={{ fontSize: 28, fontWeight: '900', color: C.text, marginTop: 6, textAlign: 'center' }}>
            {placedLabel[nl]}
          </Text>
          <Text style={{ fontSize: 15, color: C.sub, marginTop: 8, textAlign: 'center', lineHeight: 22 }}>
            {nl === 'id'
              ? `Skor ${score}/6 · Kami atur jalur ${TRACK_META[s.track].name.id} mulai dari Bab ${placedChapter}!`
              : `Score ${score}/6 · Your ${TRACK_META[s.track].name.en} track starts at Chapter ${placedChapter}!`}
          </Text>
          <CTA
            label={tr('startLearning', nl)}
            style={{ width: '100%', marginTop: 28 }}
            onPress={() => {
              setTrackChapter(s.track, placedChapter);
              setSub({ activeTrack: s.track });
              set({ onboarded: true });
              nav.reset({ name: 'tabs', tab: 'learn' });
            }}
          />
        </View>
      </Screen>
    );
  }

  const q = PLACEMENT_QS[i];
  const pick = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const ok = idx === q.ans;
    playSfx(ok ? 'correct' : 'wrong', s.sound);
    if (ok) setScore((sc) => sc + 1);
    setTimeout(() => {
      setPicked(null);
      setI((cur) => cur + 1);
    }, 650);
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12 }}>
        <RoundIcon name="chevron-back" size={34} onPress={nav.back} />
        <Progress value={(i + 1) / PLACEMENT_QS.length} style={{ flex: 1, marginHorizontal: 12 }} />
        <Text style={{ fontSize: 13, fontWeight: '700', color: C.sub }}>{i + 1}/{PLACEMENT_QS.length}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
          <Mascot k="tiger_peek" width={220} />
        </View>
        <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontSize: 14.5, fontWeight: '700', color: C.sub, textAlign: 'center' }}>{q.q[nl]}</Text>
          <Text style={{ fontSize: q.ko.length <= 2 ? 48 : 24, fontWeight: '800', color: C.text, marginTop: 10, textAlign: 'center' }}>
            {q.ko}
          </Text>
          <View style={{ marginTop: 12 }}>
            <SpeakerBtn size={42} onPress={() => sayKorean(q.audio)} />
          </View>
        </Card>
        {q.opts.map((o, idx) => (
          <Option
            key={idx}
            n={idx + 1}
            title={o[nl]}
            onPress={() => pick(idx)}
            state={picked === null ? 'idle' : idx === q.ans ? 'correct' : idx === picked ? 'wrong' : 'dim'}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}
