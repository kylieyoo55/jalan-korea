// Modal to switch between the 3 full 150-chapter tracks (General Korean, TOPIK, EPS-TOPIK) or jump chapters.
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useStore } from '../store';
import { C, shadow } from '../theme';
import { TRACK_META, type Track } from '../types';

const TRACKS: Track[] = ['general', 'topik', 'eps'];
const QUICK_JUMPS = [
  { ch: 1, label: { id: 'Bab 1 · Hangul & Dasar', en: 'Ch. 1 · Hangul & Starter' } },
  { ch: 4, label: { id: 'Bab 4 · Pemula', en: 'Ch. 4 · Beginner' } },
  { ch: 31, label: { id: 'Bab 31 · Dasar Lanjut', en: 'Ch. 31 · Elementary' } },
  { ch: 61, label: { id: 'Bab 61 · Menengah', en: 'Ch. 61 · Intermediate' } },
  { ch: 101, label: { id: 'Bab 101 · Mahir', en: 'Ch. 101 · Advanced' } },
  { ch: 148, label: { id: 'Bab 148–150 · Final', en: 'Ch. 148–150 · Finale' } },
];

export function TrackModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { s, set, setTrackChapter } = useStore();
  const nl = s.nl;
  const active = s.track;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.42)', justifyContent: 'center', padding: 20 }}>
        <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: '#fff', borderRadius: 24, padding: 20, maxHeight: '85%', ...shadow }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <Text style={{ fontSize: 19, fontWeight: '800', color: C.text }}>
              {nl === 'id' ? 'Jalur Kursus & Bab' : 'Course Track & Level'}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close-circle" size={26} color={C.muted} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: C.skyDark, marginBottom: 8 }}>
              {nl === 'id' ? '3 JALUR LENGKAP (MASING-MASING 150 BAB)' : '3 FULL TRACKS (150 CHAPTERS EACH)'}
            </Text>
            {TRACKS.map((t) => {
              const meta = TRACK_META[t];
              const on = t === active;
              return (
                <Pressable
                  key={t}
                  onPress={() => { set({ track: t }); onClose(); }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, marginBottom: 8,
                    backgroundColor: on ? C.skySoft : '#F8FAFC',
                    borderWidth: 2, borderColor: on ? C.sky : C.lineSoft,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }}>{meta.name[nl]}</Text>
                      <View style={{ backgroundColor: on ? C.skyDark : C.skySoft, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: on ? '#fff' : C.skyDark }}>{meta.badge}</Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>{meta.desc[nl]}</Text>
                  </View>
                  <Ionicons name={on ? 'checkmark-circle' : 'chevron-forward'} size={22} color={on ? C.skyDark : C.muted} />
                </Pressable>
              );
            })}

            <Text style={{ fontSize: 12.5, fontWeight: '700', color: C.skyDark, marginTop: 12, marginBottom: 8 }}>
              {nl === 'id' ? 'LOMPAT KE BAB (JALUR AKTIF)' : 'JUMP TO CHAPTER (ACTIVE TRACK)'}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {QUICK_JUMPS.map((j) => (
                <Pressable
                  key={j.ch}
                  onPress={() => { setTrackChapter(active, j.ch); onClose(); }}
                  style={{
                    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12,
                    backgroundColor: s.currentChapter[active] === j.ch ? C.skyDark : C.skySoft,
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: s.currentChapter[active] === j.ch ? '#fff' : C.skyDark }}>
                    {j.label[nl]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
