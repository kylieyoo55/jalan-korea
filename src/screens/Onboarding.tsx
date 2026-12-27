// Momoring-style Onboarding for Jalan Korea v2.0:
// 1) Native language (Bahasa Indonesia / English) + Name
// 2) Korean Track (General Korean 150 Ch / TOPIK 150 Ch / EPS-TOPIK 150 Ch)
// 3) Starting Level OR Interactive Placement Test (LevelTestScreen)
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bubble, Flag, Stage } from '../art';
import { TRACK_LEVELS } from '../data/courses';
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
                  {nl === 'id' ? 'Tes Penempatan Level (Adaptif)' : 'Find My Level · Adaptive Placement Test'}
                </Text>
                <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 2 }}>
                  {nl === 'id' ? 'Hingga 12 soal bertahap · berhenti otomatis sesuai levelmu' : 'Up to 12 tiered questions · stops automatically at your level'}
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

/* ---------- Step 3b: Adaptive 5-Tier Korean Placement Test (up to 12 Questions) ---------- */
type PlacementQ = {
  tier: 0 | 1 | 2 | 3 | 4; // 0=Hangul(Pre-A1), 1=Beginner(A1), 2=Pre-Int(A2), 3=Int(B1), 4=Upper/Adv(B2-C1)
  ko: string;
  audio?: string; // omitted on pure Hangul reading questions so learners cannot rely on audio clues
  q: G;
  opts: G[];
  ans: number;
};

const PLACEMENT_QS: PlacementQ[] = [
  // Tier 0 — Pure Hangul Reading (Pre-A1) — no audio, no loanwords
  {
    tier: 0,
    ko: '책상',
    q: { id: 'Baca kata Hangul ini — apa artinya?', en: 'Read this Hangul word — what does it mean?' },
    opts: [
      { id: 'meja belajar', en: 'desk' },
      { id: 'jendela', en: 'window' },
      { id: 'sepatu', en: 'shoes' },
      { id: 'payung', en: 'umbrella' },
    ],
    ans: 0,
  },
  {
    tier: 0,
    ko: '다리',
    q: { id: 'Baca kata Hangul ini — apa artinya?', en: 'Read this Hangul word — what does it mean?' },
    opts: [
      { id: 'kepala', en: 'head' },
      { id: 'suara', en: 'sound' },
      { id: 'kaki / jembatan', en: 'leg / bridge' },
      { id: 'pinggang', en: 'waist' },
    ],
    ans: 2,
  },

  // Tier 1 — Everyday Beginner Grammar (A1)
  {
    tier: 1,
    ko: '도서관___ 한국어를 공부해요.',
    q: { id: 'Pilih partikel yang tepat untuk melengkapi kalimat:', en: 'Choose the right particle to complete the sentence:' },
    opts: [
      { id: '에', en: '에' },
      { id: '에서', en: '에서' },
      { id: '을', en: '을' },
      { id: '까지', en: '까지' },
    ],
    ans: 1,
  },
  {
    tier: 1,
    ko: '어제 친구하고 영화를 ___.',
    q: { id: 'Pilih bentuk kata kerja lampau yang benar:', en: 'Choose the correct past-tense verb form:' },
    opts: [
      { id: '볼 거예요', en: '볼 거예요' },
      { id: '보고 싶어요', en: '보고 싶어요' },
      { id: '봤어요', en: '봤어요' },
      { id: '보지 마세요', en: '보지 마세요' },
    ],
    ans: 2,
  },

  // Tier 2 — Pre-Intermediate Connectors & Honorifics (A2)
  {
    tier: 2,
    ko: '한국에 여행 가려고 돈을 모으고 있어요.',
    audio: '한국에 여행 가려고 돈을 모으고 있어요.',
    q: { id: 'Apa maksud kalimat ini?', en: 'What does this sentence mean?' },
    opts: [
      { id: 'Sudah pulang dari wisata Korea sehingga uang habis.', en: 'Ran out of money after returning from a Korea trip.' },
      { id: 'Sedang menabung dengan tujuan pergi wisata ke Korea.', en: 'Saving money in order to travel to Korea.' },
      { id: 'Tidak jadi pergi ke Korea karena tidak punya uang.', en: 'Canceled the Korea trip because of no money.' },
      { id: 'Meminjam uang dari teman saat berwisata di Korea.', en: 'Borrowed money from a friend while traveling in Korea.' },
    ],
    ans: 1,
  },
  {
    tier: 2,
    ko: '할머니께서 지금 방에서 ___.',
    q: { id: 'Pilih kata kerja hormat (honorifik) yang tepat untuk "tidur":', en: 'Choose the proper honorific verb for "is sleeping":' },
    opts: [
      { id: '자요', en: '자요' },
      { id: '드세요', en: '드세요' },
      { id: '주무세요', en: '주무세요' },
      { id: '계세요', en: '계세요' },
    ],
    ans: 2,
  },

  // Tier 3 — Intermediate Grammar & Nuance (B1 / TOPIK II Lv.3)
  {
    tier: 3,
    ko: '민수가 내일 회의에 못 온다고 했어요.',
    audio: '민수가 내일 회의에 못 온다고 했어요.',
    q: { id: 'Apa maksud kalimat kutipan tidak langsung ini?', en: 'What does this indirect quotation mean?' },
    opts: [
      { id: 'Minsu bertanya apakah rapat besok dibatalkan.', en: 'Minsu asked if tomorrow’s meeting is canceled.' },
      { id: 'Minsu mengajak kita hadir di rapat besok.', en: 'Minsu suggested we attend tomorrow’s meeting.' },
      { id: 'Minsu mengatakan bahwa dia tidak bisa datang ke rapat besok.', en: 'Minsu said that he cannot come to tomorrow’s meeting.' },
      { id: 'Minsu menyuruh saya tidak datang ke rapat besok.', en: 'Minsu told me not to come to tomorrow’s meeting.' },
    ],
    ans: 2,
  },
  {
    tier: 3,
    ko: '창문을 열어 놓아서 방이 추워졌어요.',
    audio: '창문을 열어 놓아서 방이 추워졌어요.',
    q: { id: 'Apa nuansa "-아/어 놓다" dalam kalimat ini?', en: 'What nuance does "-아/어 놓다" express here?' },
    opts: [
      { id: 'Mencoba membuka jendela untuk pertama kalinya', en: 'Tried opening the window for the first time' },
      { id: 'Membiarkan jendela tetap terbuka sehingga ruangan jadi dingin', en: 'Left the window open (maintaining that state), so the room got cold' },
      { id: 'Hampir saja membuka jendela tetapi tidak jadi', en: 'Almost opened the window but stopped' },
      { id: 'Membuka jendela terus-menerus setiap pagi', en: 'Keeps opening the window every single morning' },
    ],
    ans: 1,
  },
  {
    tier: 3,
    ko: '지하철에서 내릴 역을 지나칠 뻔했어요.',
    audio: '지하철에서 내릴 역을 지나칠 뻔했어요.',
    q: { id: 'Apa yang sebenarnya terjadi pada pembicara?', en: 'What actually happened to the speaker?' },
    opts: [
      { id: 'Sudah terlewat stasiunnya dan harus naik arah balik.', en: 'Actually missed the station and had to go back.' },
      { id: 'Sengaja melewati stasiun itu untuk turun di stasiun berikutnya.', en: 'Intentionally skipped the station to get off later.' },
      { id: 'Hampir saja melewati stasiun turun, tetapi berhasil turun tepat waktu.', en: 'Almost missed their stop, but managed to get off in time.' },
      { id: 'Selalu melewati stasiun tersebut setiap pulang kerja.', en: 'Always misses that station on the way home.' },
    ],
    ans: 2,
  },

  // Tier 4 — Upper-Intermediate to Advanced (B2–C1 / TOPIK II Lv.4–5)
  {
    tier: 4,
    ko: '갑작스러운 폭설로 항공편이 잇따라 결항되는 바람에 승객들이 큰 불편을 겪었다.',
    audio: '갑작스러운 폭설로 항공편이 잇따라 결항되는 바람에 승객들이 큰 불편을 겪었다.',
    q: { id: 'Pilih interpretasi paling akurat dari kalimat berita ini:', en: 'Choose the most accurate interpretation of this news sentence:' },
    opts: [
      { id: 'Meskipun salju lebat turun, semua penerbangan berangkat tepat waktu.', en: 'Despite heavy snow, all flights departed on schedule.' },
      { id: 'Akibat penerbangan dibatalkan berturut-turut karena hujan salju mendadak, penumpang mengalami ketidaknyamanan besar.', en: 'Because flights were canceled one after another due to sudden heavy snow, passengers suffered major inconvenience.' },
      { id: 'Penumpang membatalkan tiket sendiri agar terhindar dari badai angin.', en: 'Passengers canceled their own tickets to avoid strong winds.' },
      { id: 'Penerbangan hanya tertunda sebentar sebelum cuaca kembali cerah.', en: 'Flights were only briefly delayed before the weather cleared.' },
    ],
    ans: 1,
  },
  {
    tier: 4,
    ko: '요즘 업무가 밀려서 휴가는커녕 주말에도 제대로 쉬지 못하고 있다.',
    audio: '요즘 업무가 밀려서 휴가는커녕 주말에도 제대로 쉬지 못하고 있다.',
    q: { id: 'Apa makna pola "-는커녕" dalam kalimat ini?', en: 'What does "-는커녕" convey in this sentence?' },
    opts: [
      { id: 'Karena pekerjaan menumpuk, jangankan liburan, akhir pekan pun tidak bisa istirahat dengan layak.', en: 'Far from taking a vacation, they cannot even rest properly on weekends due to piled-up work.' },
      { id: 'Setelah menyelesaikan liburan, mereka mulai bekerja lembur di akhir pekan.', en: 'After finishing vacation, they started working overtime on weekends.' },
      { id: 'Mereka memilih mengambil cuti tambahan daripada beristirahat di akhir pekan.', en: 'They chose to take extra leave instead of resting on weekends.' },
      { id: 'Meskipun sibuk, mereka tetap berhasil pergi berlibur di akhir pekan.', en: 'Although busy, they still managed to go on vacation over the weekend.' },
    ],
    ans: 0,
  },
  {
    tier: 4,
    ko: '온라인 소비가 급증한 반면 오프라인 매장의 매출은 뚜렷한 감소세를 보이고 있다.',
    audio: '온라인 소비가 급증한 반면 오프라인 매장의 매출은 뚜렷한 감소세를 보이고 있다.',
    q: { id: 'Hubungan apa yang ditunjukkan kalimat ini?', en: 'What relationship does this sentence describe?' },
    opts: [
      { id: 'Belanja daring dan toko fisik sama-sama mengalami kenaikan tajam.', en: 'Both online shopping and brick-and-mortar stores surged sharply.' },
      { id: 'Penjualan daring menurun sementara toko fisik mulai pulih perlahan.', en: 'Online sales declined while physical stores slowly recovered.' },
      { id: 'Sementara konsumsi daring melonjak tajam, penjualan toko fisik justru menunjukkan tren penurunan yang jelas.', en: 'Whereas online consumption surged, offline store sales are showing a clear downward trend.' },
      { id: 'Penurunan belanja daring menyebabkan toko fisik terpaksa ditutup.', en: 'The drop in online consumption forced physical stores to close.' },
    ],
    ans: 2,
  },
];

type PlacementBand = 'starter' | 'basic' | 'beginner' | 'preint' | 'intermediate' | 'upper' | 'advanced';

function computePlacement(tierScores: [number, number, number, number, number]): PlacementBand {
  const [t0, t1, t2, t3, t4] = tierScores;
  if (t0 < 2) return 'starter';       // Missed basic Hangul reading -> Start from Hangul
  if (t1 < 2) return 'basic';         // Can read Hangul, needs A1 foundations
  if (t2 < 2) return 'beginner';      // Solid A1, needs A2 connectors & honorifics
  if (t3 < 2) return 'preint';        // Solid A2, needs B1 intermediate grammar
  if (t4 < 2) return 'intermediate';  // Solid B1 (passed >=2/3 of Tier 3)
  const lowerTotal = t0 + t1 + t2 + t3; // max 9
  if (t4 === 3 && lowerTotal >= 8) return 'advanced'; // Must ace ALL 3 Tier-4 questions + >=8/9 lower
  return 'upper';
}

function chapterForBand(track: Track, band: PlacementBand): number {
  const levels = TRACK_LEVELS[track];
  if (band === 'starter') return 1;
  if (band === 'basic') return 3;
  if (track === 'general') {
    const idx = band === 'beginner' ? 1 : band === 'preint' ? 2 : band === 'intermediate' ? 3 : band === 'upper' ? 4 : 5;
    return levels[idx]?.from ?? 1;
  }
  if (track === 'topik') {
    const idx = band === 'beginner' ? 0 : band === 'preint' ? 1 : band === 'intermediate' ? 2 : band === 'upper' ? 3 : 4;
    return levels[idx]?.from ?? 1;
  }
  // eps
  const idx = band === 'beginner' ? 1 : band === 'preint' ? 2 : band === 'intermediate' ? 3 : band === 'upper' ? 4 : 5;
  return levels[idx]?.from ?? 1;
}

const BAND_META: Record<PlacementBand, { label: G; sub: G; cefr: string }> = {
  starter: {
    cefr: 'Pre-A1',
    label: { id: 'Pemula Hangul (Starter)', en: 'Hangul Starter' },
    sub: { id: 'Mulai dari huruf Hangul & bunyi dasar agar pondasimu kuat!', en: 'Start from Hangul letters & sounds to build a rock-solid foundation!' },
  },
  basic: {
    cefr: 'Pre-A1 → A1',
    label: { id: 'Dasar · Bisa Baca Hangul', en: 'Basic · Hangul Reader' },
    sub: { id: 'Kamu sudah bisa membaca Hangul! Ayo mulai dari kosakata & partikel dasar.', en: 'You can read Hangul! Let’s start with core vocabulary and basic particles.' },
  },
  beginner: {
    cefr: 'A1',
    label: { id: 'Pemula (Beginner)', en: 'Beginner (A1)' },
    sub: { id: 'Dasar Hangul & kalimat sederhana sudah oke — lanjut ke percakapan harian!', en: 'Basic Hangul and simple sentences look good — ready for everyday Korean!' },
  },
  preint: {
    cefr: 'A2',
    label: { id: 'Pra-Menengah (Pre-Intermediate)', en: 'Pre-Intermediate (A2)' },
    sub: { id: 'Tata bahasa dasar & honorifik sudah cukup baik — ayo tingkatkan ke kalimat penghubung!', en: 'Solid basics & honorifics — ready for connectors, plans, and longer conversations!' },
  },
  intermediate: {
    cefr: 'B1',
    label: { id: 'Menengah (Intermediate)', en: 'Intermediate (B1)' },
    sub: { id: 'Pemahaman kutipan & nuansa menengah bagus — siap masuk percakapan alami!', en: 'Strong grasp of intermediate grammar & nuance — ready for natural Korean!' },
  },
  upper: {
    cefr: 'B2',
    label: { id: 'Menengah Atas (Upper-Intermediate)', en: 'Upper-Intermediate (B2)' },
    sub: { id: 'Kemampuan bahasa Koreamu tinggi — siap masuk berita, opini & idiom!', en: 'Strong Korean proficiency — ready for news, opinions, and natural idioms!' },
  },
  advanced: {
    cefr: 'C1',
    label: { id: 'Mahir (Advanced)', en: 'Advanced (C1)' },
    sub: { id: 'Luar biasa! Kamu lulus semua tingkat termasuk berita & nuansa tingkat lanjut.', en: 'Impressive! You aced every tier including formal news and advanced nuances.' },
  },
};

const TIER_TAGS: Record<PlacementQ['tier'], G> = {
  0: { id: 'Tahap 1 · Membaca Hangul', en: 'Tier 1 · Hangul Reading' },
  1: { id: 'Tahap 2 · Tata Bahasa Dasar (A1)', en: 'Tier 2 · Beginner Grammar (A1)' },
  2: { id: 'Tahap 3 · Pra-Menengah (A2)', en: 'Tier 3 · Pre-Intermediate (A2)' },
  3: { id: 'Tahap 4 · Menengah (B1)', en: 'Tier 4 · Intermediate (B1)' },
  4: { id: 'Tahap 5 · Mahir (B2–C1)', en: 'Tier 5 · Upper & Advanced (B2–C1)' },
};

export function LevelTestScreen() {
  const { s, set, setTrackChapter } = useStore();
  const { setSub } = useSubscription();
  const { isAdmin } = useAuth();
  const nav = useNav();
  const nl = s.nl;
  const [i, setI] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [tierScores, setTierScores] = useState<[number, number, number, number, number]>([0, 0, 0, 0, 0]);
  const [picked, setPicked] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const done = finished || i >= PLACEMENT_QS.length;
  const band = computePlacement(tierScores);
  const placedChapter = chapterForBand(s.track, band);
  const meta = BAND_META[band];
  const totalCorrect = tierScores.reduce((a, b) => a + b, 0);

  if (done) {
    return (
      <Screen>
        <View style={{ flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center' }}>
          <Mascot k="tiger_main" width={182} />
          <View style={{ backgroundColor: C.skySoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, marginTop: 14 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>
              {nl === 'id' ? 'HASIL TES LEVEL' : 'PLACEMENT RESULT'} · {meta.cefr}
            </Text>
          </View>
          <Text style={{ fontSize: 27, fontWeight: '900', color: C.text, marginTop: 8, textAlign: 'center' }}>
            {meta.label[nl]}
          </Text>
          <Text style={{ fontSize: 14.5, color: C.sub, marginTop: 8, textAlign: 'center', lineHeight: 22 }}>
            {meta.sub[nl]}
          </Text>
          <Text style={{ fontSize: 12.5, color: C.muted, marginTop: 8, fontWeight: '700' }}>
            {nl === 'id'
              ? `Benar ${totalCorrect}/${answered} soal · Jalur ${TRACK_META[s.track].name.id}${isAdmin ? ` (Bab ${placedChapter})` : ''}`
              : `${totalCorrect}/${answered} correct · ${TRACK_META[s.track].name.en}${isAdmin ? ` (Ch. ${placedChapter})` : ''}`}
          </Text>
          <CTA
            label={tr('startLearning', nl)}
            style={{ width: '100%', marginTop: 26 }}
            onPress={() => {
              setTrackChapter(s.track, placedChapter);
              setSub({ activeTrack: s.track });
              set({ onboarded: true });
              nav.reset({ name: 'tabs', tab: 'learn' });
            }}
          />
          <Tap onPress={nav.back} style={{ marginTop: 14, paddingVertical: 8 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.skyDark }}>
              {nl === 'id' ? 'Atau pilih level secara manual' : 'Or pick my starting level manually'}
            </Text>
          </Tap>
        </View>
      </Screen>
    );
  }

  const q = PLACEMENT_QS[i];

  const recordAnswer = (idx: number | null) => {
    if (picked !== null) return;
    setPicked(idx ?? -1);
    const ok = idx !== null && idx === q.ans;
    playSfx(ok ? 'correct' : 'wrong', s.sound);

    const nextScores: [number, number, number, number, number] = [...tierScores] as [number, number, number, number, number];
    if (ok) nextScores[q.tier] += 1;
    setTierScores(nextScores);
    setAnswered((a) => a + 1);

    // Adaptive early stop at the end of each tier so beginners aren't forced to guess advanced TOPIK II items
    const nextIdx = i + 1;
    const endOfTier = nextIdx >= PLACEMENT_QS.length || PLACEMENT_QS[nextIdx].tier !== q.tier;
    let shouldStop = nextIdx >= PLACEMENT_QS.length;
    if (endOfTier && !shouldStop) {
      if (q.tier === 0 && nextScores[0] < 2) shouldStop = true; // Missed Hangul reading -> Starter
      else if (q.tier === 1 && nextScores[1] < 2) shouldStop = true; // Needs A1 basics -> Basic
      else if (q.tier === 2 && nextScores[2] < 2) shouldStop = true; // Needs A2 -> Beginner
      else if (q.tier === 3 && nextScores[3] < 2) shouldStop = true; // Needs B1 -> Pre-Intermediate
    }

    setTimeout(() => {
      setPicked(null);
      if (shouldStop) setFinished(true);
      else setI(nextIdx);
    }, 550);
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12 }}>
        <RoundIcon name="chevron-back" size={34} onPress={nav.back} />
        <Progress value={(i + 1) / PLACEMENT_QS.length} style={{ flex: 1, marginHorizontal: 12 }} />
        <Text style={{ fontSize: 13, fontWeight: '700', color: C.sub }}>{i + 1}/{PLACEMENT_QS.length}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 28 }}>
        <View style={{ alignItems: 'center', marginBottom: 4 }}>
          <View style={{ backgroundColor: C.skySoft, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>{TIER_TAGS[q.tier][nl]}</Text>
          </View>
        </View>
        <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
          <Mascot k="tiger_peek" width={205} />
        </View>
        <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: C.sub, textAlign: 'center' }}>{q.q[nl]}</Text>
          <Text
            style={{
              fontSize: q.ko.length <= 4 ? 40 : q.ko.length <= 24 ? 22 : 18.5,
              fontWeight: '800',
              color: C.text,
              marginTop: 10,
              textAlign: 'center',
              lineHeight: q.ko.length <= 4 ? 48 : 28,
            }}
          >
            {q.ko}
          </Text>
          {q.audio ? (
            <View style={{ marginTop: 12 }}>
              <SpeakerBtn size={42} onPress={() => sayKorean(q.audio!)} />
            </View>
          ) : null}
        </Card>
        {q.opts.map((o, idx) => (
          <Option
            key={idx}
            n={idx + 1}
            title={o[nl]}
            onPress={() => recordAnswer(idx)}
            state={picked === null ? 'idle' : idx === q.ans ? 'correct' : idx === picked ? 'wrong' : 'dim'}
          />
        ))}
        <Tap
          onPress={() => recordAnswer(null)}
          style={{
            marginTop: 6,
            paddingVertical: 12,
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: C.line,
            backgroundColor: '#fff',
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '700', color: C.sub }}>
            {nl === 'id' ? 'Saya belum tahu (Lewati)' : "I don't know this yet (Skip)"}
          </Text>
        </Tap>
      </ScrollView>
    </Screen>
  );
}
