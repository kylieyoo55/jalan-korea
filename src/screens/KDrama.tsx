// K-Drama tab (Momoring Drama flow 100% preserved, renamed to K-Drama, migrated from Jalan Korea Conversation data).
// Uses Momoring's Chinese character portraits (Person.tsx) and Zone B natural Chirp3-HD Korean audio.
import { Ionicons } from '@expo/vector-icons';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useScreenSize } from '../components/DeviceFrame';
import { Person } from '../components/Person';
import {
  KDRAMA_GROUPS,
  KDRAMA_GROUP_SIZE,
  KDRAMA_MAX_WRONG,
  KDRAMA_QUIZ_SIZE,
  KDRAMA_SCENES,
  LOOK_VOICE,
  buildKDramaQuiz,
  sceneById,
  scenesInGroup,
} from '../data/kdrama';
import { IMG } from '../images';
import { useNav } from '../nav';
import { playSfx } from '../sfx';
import { useStore } from '../store';
import { C, shadow } from '../theme';
import type { DramaLine, DramaScene } from '../types';
import { CTA, Card, FullMascot, Mascot, Option, Progress, RoundIcon, Screen, SpeakerBtn, Tap, sayKorean, st, stopAllSpeech } from '../ui';
import { TabBar } from './Main';

const PASS_XP = 30;
const MIN_TILE = 84;

function SceneRow({ sc, indexInGroup }: { sc: DramaScene; indexInGroup: number }) {
  const { s } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const passed = s.kdramaPassed.includes(sc.id);
  const groupScenes = scenesInGroup(sc.group);
  const open = indexInGroup === 0 || s.kdramaPassed.includes(groupScenes[indexInGroup - 1].id);

  return (
    <Tap onPress={open ? () => nav.push({ name: 'kdramaScene', id: sc.id }) : undefined} style={{ marginBottom: 12 }}>
      <View style={[st.card, { padding: 16, flexDirection: 'row', alignItems: 'center', opacity: open ? 1 : 0.62 }]}>
        <View
          style={{
            width: 46, height: 46, borderRadius: 23,
            backgroundColor: passed ? C.green : open ? C.skySoft : '#E2E8F0',
            alignItems: 'center', justifyContent: 'center', marginRight: 14,
          }}
        >
          <Ionicons name={passed ? 'checkmark' : open ? 'film' : 'lock-closed'} size={22} color={passed ? '#fff' : open ? C.skyDark : C.muted} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.skyDark }}>
            EP.{indexInGroup + 1} · {sc.sub[nl]}
          </Text>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, marginTop: 2 }}>{sc.title}</Text>
          <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 1 }}>{sc.rom}</Text>
        </View>
        <Ionicons name={open ? 'chevron-forward' : 'lock-closed'} size={20} color={C.muted} />
      </View>
    </Tap>
  );
}

export function KDramaScreen() {
  const { s } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const { width } = useScreenSize();
  const cols = width >= 600 ? 3 : 2;
  const tileW = cols === 3 ? '31.5%' : '48.5%';
  const passedCount = KDRAMA_SCENES.filter((x) => s.kdramaPassed.includes(x.id)).length;
  const next = KDRAMA_SCENES.find((x) => !s.kdramaPassed.includes(x.id)) ?? KDRAMA_SCENES[0];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 18 }}>
        <Text style={[st.h1, { textAlign: 'left' }]}>K-Drama</Text>
        <Text style={[st.h1sub, { textAlign: 'left' }]}>
          {nl === 'id'
            ? `Bahasa Korea nyata ala lokal · ${passedCount}/${KDRAMA_SCENES.length} selesai`
            : `Real local Korean expressions · ${passedCount}/${KDRAMA_SCENES.length} passed`}
        </Text>

        {/* Peeking 3D Baby Tiger + Continue Next Episode Banner */}
        <View style={{ alignItems: 'center', marginTop: 8, marginBottom: -10, zIndex: 3 }}>
          <Mascot k="tiger_study" width={92 * IMG.tiger_study.ar} />
        </View>
        <Tap onPress={() => nav.push({ name: 'kdramaScene', id: next.id })} style={{ marginBottom: 14 }}>
          <View style={[st.card, { paddingVertical: 13, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: C.skyDark, borderColor: C.skyDark }]}>
            <Ionicons name="play-circle" size={36} color="#fff" style={{ marginRight: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#E0F2FE' }}>
                {nl === 'id' ? `Lanjut Nonton & Belajar · ${next.sub.id}` : `Continue · ${next.sub.en}`}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: 17.5, fontWeight: '800', color: '#fff', marginTop: 1 }}>{next.title}</Text>
              <Text numberOfLines={1} style={{ fontSize: 12, color: '#BAE6FD' }}>{next.rom}</Text>
            </View>
          </View>
        </Tap>

        {/* 10 K-Drama category tiles (10 episodes each = 100 scenes) */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {KDRAMA_GROUPS.map((g) => {
            const list = scenesInGroup(g.id);
            const done = list.filter((x) => s.kdramaPassed.includes(x.id)).length;
            const full = done === list.length;
            const isNow = next.group === g.id;
            return (
              <Tap key={g.id} onPress={() => nav.push({ name: 'kdramaGroup', group: g.id })} style={{ width: tileW, marginBottom: 10 }}>
                <View style={[st.card, { minHeight: MIN_TILE, padding: 13, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: isNow ? C.sky : 'transparent' }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={full ? 'checkmark-circle' : 'film'} size={17} color={full ? C.green : C.skyDark} style={{ marginRight: 6 }} />
                    <Text numberOfLines={2} style={{ fontSize: 14.5, fontWeight: '800', color: C.text, textAlign: 'center', flexShrink: 1 }}>
                      {g.name[nl]}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11.5, color: C.skyDark, marginTop: 3, fontWeight: '600' }}>{g.ko}</Text>
                  <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
                    {done}/{KDRAMA_GROUP_SIZE} {nl === 'id' ? 'selesai' : 'passed'}
                  </Text>
                  <View style={{ width: '82%', height: 6, borderRadius: 3, backgroundColor: C.skySoft, marginTop: 6, overflow: 'hidden' }}>
                    <View style={{ width: `${(done / list.length) * 100}%`, height: 6, backgroundColor: C.green }} />
                  </View>
                </View>
              </Tap>
            );
          })}
        </View>
      </ScrollView>
      <TabBar tab="kdrama" />
    </Screen>
  );
}

export function KDramaGroupScreen({ group }: { group: number }) {
  const { s } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const meta = KDRAMA_GROUPS[group] ?? KDRAMA_GROUPS[0];
  const scenes = scenesInGroup(group);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 6 }}>
        <RoundIcon name="chevron-back" size={34} onPress={nav.back} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text numberOfLines={1} style={{ fontSize: 19, fontWeight: '800', color: C.text }}>{meta.name[nl]}</Text>
          <Text style={{ fontSize: 12.5, color: C.skyDark, fontWeight: '600' }}>{meta.ko}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 10, paddingBottom: 30 }}>
        {scenes.map((sc, idx) => <SceneRow key={sc.id} sc={sc} indexInGroup={idx} />)}
      </ScrollView>
      <TabBar tab="kdrama" />
    </Screen>
  );
}

export function KDramaSceneScreen({ id }: { id: string }) {
  const { s } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const sc = sceneById(id) ?? KDRAMA_SCENES[0];
  const [stage, setStage] = useState<'talk' | 'words' | 'quiz'>('talk');
  const go = (x: typeof stage) => { stopAllSpeech(); setStage(x); };

  if (stage === 'quiz') return <KDramaQuiz sc={sc} onReview={() => go('talk')} />;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10 }}>
        <RoundIcon name={stage === 'talk' ? 'close' : 'chevron-back'} size={34} onPress={stage === 'talk' ? nav.back : () => go('talk')} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: C.skyDark }}>
            {stage === 'talk'
              ? (nl === 'id' ? '1 · Dialog K-Drama' : '1 · K-Drama Dialogue')
              : (nl === 'id' ? '2 · Ungkapan Buku vs Nyata' : '2 · Textbook vs Real Korean')}
          </Text>
          <Text style={{ fontSize: 18.5, fontWeight: '800', color: C.text }}>{sc.title}</Text>
          <Text style={{ fontSize: 12, color: C.sub }}>{sc.rom}</Text>
        </View>
      </View>
      {stage === 'talk' ? <Talk sc={sc} onNext={() => go('words')} /> : <Words sc={sc} onNext={() => go('quiz')} />}
    </Screen>
  );
}

function LineHelp({ sc, line }: { sc: DramaScene; line: DramaLine }) {
  const { s } = useStore();
  const nl = s.nl;
  const voice = LOOK_VOICE[sc.cast[line.who].look];
  return (
    <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 }}>
      <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark, marginBottom: 4 }}>
        {nl === 'id' ? 'Penjelasan Nuansa' : 'What it really means'}
      </Text>
      <Text style={{ fontSize: 13.5, color: C.text, lineHeight: 20 }}>{line.note[nl]}</Text>
      <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark, marginTop: 10, marginBottom: 4 }}>
        {nl === 'id' ? 'Ungkapan Kunci' : 'Key Phrases'}
      </Text>
      {line.words.map((w) => (
        <Pressable
          key={w.ko}
          onPress={() => sayKorean(w.ko, { voice, zone: 'natural' })}
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 5 }}
        >
          <Ionicons name="volume-medium" size={16} color={C.skyDark} style={{ marginRight: 7 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: C.text }}>
              {w.ko} <Text style={{ fontSize: 12, fontWeight: '400', color: C.sub }}>{w.rom}</Text>
            </Text>
            <Text style={{ fontSize: 13, color: C.sub }}>{w.m[nl]}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function Talk({ sc, onNext }: { sc: DramaScene; onNext: () => void }) {
  const { s } = useStore();
  const nl = s.nl;
  const [n, setN] = useState(0);
  const [meaning, setMeaning] = useState(true);
  const [open, setOpen] = useState<number[]>([]);
  const follow = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const end = n >= sc.lines.length;

  const speak = (i: number) => {
    const l = sc.lines[i];
    sayKorean(l.ko, { voice: LOOK_VOICE[sc.cast[l.who].look], zone: 'natural' });
  };
  const toggle = (i: number) => {
    follow.current = i === n - 1;
    setOpen(open.includes(i) ? open.filter((x) => x !== i) : [...open, i]);
  };

  return (
    <>
      <ScrollView
        ref={scroll}
        onContentSizeChange={() => { if (follow.current) scroll.current?.scrollToEnd({ animated: true }); }}
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 16 }}
      >
        <Card style={{ padding: 14, marginBottom: 14, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, fontSize: 14, color: C.text, fontWeight: '600' }}>{sc.sub[nl]}</Text>
          <Pressable
            onPress={() => setMeaning(!meaning)}
            hitSlop={8}
            style={{ backgroundColor: C.skySoft, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, marginLeft: 10 }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: C.skyDark }}>
              {meaning ? (nl === 'id' ? 'Sembunyikan arti' : 'Hide meaning') : nl === 'id' ? 'Lihat arti' : 'Show meaning'}
            </Text>
          </Pressable>
        </Card>

        {n === 0 ? (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 32, marginTop: 28 }}>
            {(['A', 'B'] as const).map((k) => (
              <View key={k} style={{ alignItems: 'center' }}>
                {/* Uses Momoring's Chinese character portraits for K-Drama cast */}
                <Person look={sc.cast[k].look} size={126} ring={k === 'B' ? C.sky : '#fff'} />
                <Text style={{ fontSize: 17, fontWeight: '800', color: C.text, marginTop: 12 }}>{sc.cast[k].name}</Text>
                <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 2 }}>{sc.cast[k].rom}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {sc.lines.slice(0, n).map((l, i) => {
          const b = l.who === 'B';
          const shown = open.includes(i);
          const face = (
            <View style={{ marginLeft: b ? 8 : 0, marginRight: b ? 0 : 8 }}>
              <Person look={sc.cast[l.who].look} size={56} ring={b ? C.sky : '#fff'} />
            </View>
          );
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', alignSelf: b ? 'flex-end' : 'flex-start', maxWidth: '94%', marginBottom: 12 }}>
              {!b ? face : null}
              <View style={{ flexShrink: 1, alignItems: b ? 'flex-end' : 'flex-start' }}>
                <Text style={{ fontSize: 12, color: C.sub, marginBottom: 3 }}>
                  {l.who} · {sc.cast[l.who].name}
                </Text>
                <View style={{ backgroundColor: b ? C.skyBubble : '#fff', borderRadius: 16, padding: 12, ...shadow }}>
                  <Tap onPress={() => speak(i)}>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, lineHeight: 25 }}>{l.ko}</Text>
                    <Text style={{ fontSize: 12, color: C.skyDark, marginTop: 2 }}>{l.rom}</Text>
                    {meaning ? <Text style={{ fontSize: 13, color: C.sub, marginTop: 3 }}>{l.m[nl]}</Text> : null}
                  </Tap>
                  <Pressable
                    onPress={() => toggle(i)}
                    hitSlop={6}
                    style={{
                      flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 9,
                      backgroundColor: b ? '#fff' : C.skySoft, borderRadius: 11, paddingHorizontal: 10, paddingVertical: 5,
                    }}
                  >
                    <Ionicons name="bulb-outline" size={14} color={C.skyDark} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: C.skyDark, marginHorizontal: 4 }}>
                      {nl === 'id' ? 'Penjelasan' : 'Explain'}
                    </Text>
                    <Ionicons name={shown ? 'chevron-up' : 'chevron-down'} size={13} color={C.skyDark} />
                  </Pressable>
                  {shown ? <LineHelp sc={sc} line={l} /> : null}
                </View>
              </View>
              {b ? face : null}
            </View>
          );
        })}
      </ScrollView>

      <View style={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: 18 }}>
        <CTA
          label={
            end
              ? (nl === 'id' ? 'Lihat Ungkapan Kunci' : 'Key Expressions')
              : n === 0
                ? (nl === 'id' ? 'Mulai Dialog K-Drama' : 'Start Dialogue')
                : `${nl === 'id' ? 'Baris berikutnya' : 'Next line'} ${n}/${sc.lines.length}`
          }
          onPress={end ? onNext : () => { follow.current = true; setN(n + 1); speak(n); }}
        />
      </View>
    </>
  );
}

function Words({ sc, onNext }: { sc: DramaScene; onNext: () => void }) {
  const { s } = useStore();
  const nl = s.nl;
  return (
    <>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 16 }}>
        {sc.expr.map((e, idx) => (
          <Card key={idx} style={{ padding: 16, marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.muted }}>
                  {nl === 'id' ? 'Versi Buku Pelajaran' : 'Textbook Korean'}
                </Text>
                <Text style={{ fontSize: 14.5, color: C.sub, textDecorationLine: 'line-through', marginTop: 2 }}>{e.book}</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark, marginTop: 10 }}>
                  {nl === 'id' ? 'Dipakai Orang Korea Sehari-hari' : 'Real Local Korean'}
                </Text>
                <Text style={{ fontSize: 21, fontWeight: '800', color: C.text, marginTop: 2 }}>{e.real}</Text>
                <Text style={{ fontSize: 12.5, color: C.skyDark, marginTop: 2 }}>{e.rom}</Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 6 }}>{e.m[nl]}</Text>
                <Text style={{ fontSize: 13, color: C.sub, marginTop: 4, lineHeight: 19 }}>{e.note[nl]}</Text>
              </View>
              <SpeakerBtn size={42} onPress={() => sayKorean(e.real, { zone: 'natural', voice: LOOK_VOICE[sc.cast.A.look] })} />
            </View>
          </Card>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: 18 }}>
        <CTA label={nl === 'id' ? `Mulai Kuis ${KDRAMA_QUIZ_SIZE} Soal` : `Take ${KDRAMA_QUIZ_SIZE}-Question Quiz`} onPress={onNext} />
      </View>
    </>
  );
}

function KDramaQuiz({ sc, onReview }: { sc: DramaScene; onReview: () => void }) {
  const { s, set, addXp } = useStore();
  const nav = useNav();
  const { height } = useScreenSize();
  const nl = s.nl;
  const [items, setItems] = useState(() => buildKDramaQuiz(sc, nl));
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  useLayoutEffect(() => { stopAllSpeech(); }, [i]);

  const q = items[i];
  const total = items.length;
  const ok = wrong <= KDRAMA_MAX_WRONG;

  const choose = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    const right = optIdx === q.answer;
    playSfx(right ? 'correct' : 'wrong', s.sound);
    if (!right) setWrong((w) => w + 1);
  };

  const next = () => {
    setPicked(null);
    if (i + 1 < total) { setI(i + 1); return; }
    setI(total);
    playSfx(ok ? 'perfect' : 'fail', s.sound);
    if (ok && !s.kdramaPassed.includes(sc.id)) {
      set({ kdramaPassed: [...s.kdramaPassed, sc.id] });
      addXp(PASS_XP);
    }
  };

  const retry = () => {
    setItems(buildKDramaQuiz(sc, nl));
    setI(0); setWrong(0); setPicked(null);
  };

  if (!q) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {ok ? (
          <FullMascot k="tiger_done" maxH={height * 0.42} />
        ) : (
          <View style={{ alignItems: 'center', paddingTop: 60 }}>
            <Mascot k="tiger_study" width={170} />
          </View>
        )}
        <View style={{ paddingHorizontal: 24, marginTop: 12 }}>
          <Text style={{ fontSize: 28, fontWeight: '800', color: C.skyDark, textAlign: 'center' }}>
            {ok ? (nl === 'id' ? 'Lulus K-Drama!' : 'You Passed!') : nl === 'id' ? 'Coba sekali lagi!' : 'One more try'}
          </Text>
          <Text style={{ fontSize: 16, fontWeight: '600', color: C.text, textAlign: 'center', marginTop: 10 }}>
            {nl === 'id' ? `${total - wrong} benar dari ${total} soal` : `${total - wrong} of ${total} correct`}
          </Text>
          <Text style={{ fontSize: 14, color: C.sub, textAlign: 'center', marginTop: 8, lineHeight: 21 }}>
            {ok
              ? (nl === 'id' ? 'Episode K-Drama berikutnya sudah terbuka!' : 'The next K-Drama episode is now unlocked!')
              : nl === 'id'
                ? `Salah ${KDRAMA_MAX_WRONG + 1} atau lebih belum membuka episode berikutnya.`
                : `Keep mistakes to ${KDRAMA_MAX_WRONG} or fewer to unlock the next scene.`}
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ padding: 22, gap: 10 }}>
          {ok ? (
            <CTA label={nl === 'id' ? 'Kembali ke K-Drama' : 'Continue'} onPress={() => nav.reset({ name: 'tabs', tab: 'kdrama' })} />
          ) : (
            <>
              <CTA label={nl === 'id' ? 'Coba Lagi' : 'Try Again'} arrow={false} onPress={retry} />
              <Pressable onPress={onReview} style={{ alignItems: 'center', paddingVertical: 10 }}>
                <Text style={{ color: C.skyDark, fontWeight: '700', fontSize: 15 }}>
                  {nl === 'id' ? 'Lihat Dialog Lagi' : 'Review Dialogue'}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    );
  }

  const right = picked === q.answer;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingTop: 12 }}>
        <RoundIcon name="close" size={34} onPress={() => nav.reset({ name: 'tabs', tab: 'kdrama' })} />
        <Progress value={(i + (picked !== null ? 1 : 0)) / total} style={{ flex: 1, marginLeft: 12 }} />
        <Text style={{ marginLeft: 10, color: ok ? C.sub : C.heart, fontWeight: '700', fontSize: 13 }}>
          ✕ {wrong}/{KDRAMA_MAX_WRONG}
        </Text>
      </View>
      <Text style={{ textAlign: 'center', color: C.sub, fontSize: 13, marginTop: 8 }}>{i + 1}/{total}</Text>

      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 18 }}>
        <Card style={{ padding: 22, marginBottom: 16, alignItems: 'center', justifyContent: 'center', minHeight: 165 }}>
          <Text style={{ fontSize: 16.5, fontWeight: '700', color: C.text, textAlign: 'center', lineHeight: 24 }}>
            {q.prompt[nl]}
          </Text>
          {q.ko ? <Text style={{ fontSize: 24, fontWeight: '800', color: C.skyDark, marginTop: 10, textAlign: 'center' }}>{q.ko}</Text> : null}
          {q.rom ? <Text style={{ fontSize: 13, color: C.sub, marginTop: 3 }}>{q.rom}</Text> : null}
          {q.audio ? (
            <View style={{ marginTop: 12 }}>
              <SpeakerBtn size={44} onPress={() => sayKorean(q.audio!, { voice: q.voice, zone: 'natural' })} />
            </View>
          ) : null}
        </Card>

        {q.options.map((o, idx) => (
          <Option
            key={idx}
            n={idx + 1}
            title={o.title}
            sub={o.sub}
            onPress={picked === null ? () => choose(idx) : undefined}
            state={picked === null ? 'idle' : idx === q.answer ? 'correct' : idx === picked ? 'wrong' : 'dim'}
          />
        ))}
      </ScrollView>

      {picked !== null ? (
        <View style={{ paddingHorizontal: 22, paddingBottom: 18, paddingTop: 6 }}>
          <View
            style={{
              backgroundColor: right ? C.greenBg : '#FFF1F2',
              borderWidth: 1, borderColor: right ? C.greenLine : '#FDA4AF',
              borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 10,
            }}
          >
            <Text style={{ color: right ? C.green : C.heart, fontWeight: '700', textAlign: 'center' }}>
              {right ? (nl === 'id' ? 'Benar!' : 'Correct!') : `${nl === 'id' ? 'Jawaban: ' : 'Answer: '}${q.options[q.answer].title}`}
            </Text>
          </View>
          <CTA label={nl === 'id' ? 'Lanjutkan' : 'Continue'} arrow={false} onPress={next} />
        </View>
      ) : null}
    </Screen>
  );
}
