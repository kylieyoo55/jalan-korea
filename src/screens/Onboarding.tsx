// 3-step Momoring-style Onboarding for Jalan Korea v2.0:
// 1) Native language (Bahasa Indonesia / English) + Name
// 2) Korean Track (General Korean 150 Ch / TOPIK 150 Ch / EPS-TOPIK 150 Ch)
// 3) Starting Chapter Level
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bubble, Flag, Stage } from '../art';
import { tr } from '../i18n';
import type { ImgKey } from '../images';
import { useNav } from '../nav';
import { useStore } from '../store';
import { C } from '../theme';
import { TRACK_META, type NL, type Track } from '../types';
import { Card, FlatCTA, Mascot, RoundIcon, Screen, Tap, st } from '../ui';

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

const sel = (on: boolean) => (on ? { borderColor: C.skyDark, borderWidth: 2.5 } : { borderColor: 'transparent', borderWidth: 2.5 });

/* ---------- Step 1: UI Language (Indonesian / English) & Name ---------- */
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
        <Card style={{ marginHorizontal: 22, marginTop: 46 }}>
          <Stage height={134} pop={44}>
            <Mascot k="tiger_wave" width={136} style={{ marginBottom: 2 }} />
            <Bubble text="안녕하세요!" style={{ left: 12, top: 10 }} />
            <Bubble text={nl === 'id' ? 'Halo!' : 'Hello!'} style={{ right: 14, top: 10 }} />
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
  const nav = useNav();
  const nl = s.nl;
  const [track, setTrack] = useState<Track>(s.track);
  const cards: { k: Track; icon: ImgKey; tag: string }[] = [
    { k: 'general', icon: 'tiger_wave', tag: '150 Chapters · 5+1' },
    { k: 'topik', icon: 'tiger_study', tag: '150 Chapters · TOPIK I–II' },
    { k: 'eps', icon: 'tiger_speak', tag: '150 Chapters · EPS-TOPIK' },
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
                      <View style={{ backgroundColor: C.skySoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: C.skyDark }}>{meta.badge}</Text>
                      </View>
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

/* ---------- Step 3: Starting Level ---------- */
export function LevelScreen() {
  const { s, set, setTrackChapter } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const [ch, setCh] = useState(1);

  const levels: { ch: number; icon: ImgKey; title: string; sub: string }[] = [
    { ch: 1, icon: 'icon_basics', title: tr('startHangul', nl), sub: tr('startHangulSub', nl) },
    { ch: 4, icon: 'icon_beginner', title: tr('startElem', nl), sub: tr('startElemSub', nl) },
    { ch: 51, icon: 'icon_intermediate', title: tr('startMid', nl), sub: tr('startMidSub', nl) },
    { ch: 101, icon: 'icon_advanced', title: tr('startAdv', nl), sub: tr('startAdvSub', nl) },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        <Header title={tr('chooseLevel', nl)} sub={tr('chooseLevelSub', nl)} onBack={nav.back} />
        <View style={{ paddingHorizontal: 22 }}>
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
            set({ onboarded: true });
            nav.reset({ name: 'tabs', tab: 'learn' });
          }}
        />
      </Footer>
    </Screen>
  );
}
