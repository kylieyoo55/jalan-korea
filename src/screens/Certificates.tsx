// Official Jalan Korea Completion Certificates screen (General 150, TOPIK 150, EPS-TOPIK 150).
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useNav } from '../nav';
import { useDisplayName, useStore } from '../store';
import { C } from '../theme';
import { TRACK_META, type Track } from '../types';
import { Card, Mascot, RoundIcon, Screen } from '../ui';

const TRACKS: Track[] = ['general', 'topik', 'eps'];

export function CertificatesScreen() {
  const { s } = useStore();
  const name = useDisplayName();
  const nav = useNav();
  const nl = s.nl;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 8 }}>
        <RoundIcon name="chevron-back" size={36} onPress={nav.back} />
        <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginLeft: 12 }}>
          {nl === 'id' ? 'Sertifikat Kelulusan' : 'Completion Certificates'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 32 }}>
        {TRACKS.map((t) => {
          const cert = s.certificates.find((c) => c.track === t);
          const meta = TRACK_META[t];
          return (
            <Card key={t} style={{ marginBottom: 14, overflow: 'hidden' }}>
              <LinearGradient
                colors={cert ? ['#7DD3FC', '#0284C7'] : ['#E2EFF8', '#CBD5E1']}
                style={{ padding: 18, flexDirection: 'row', alignItems: 'center' }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: cert ? '#E0F2FE' : C.sub, letterSpacing: 0.6 }}>
                    JALAN KOREA OFFICIAL CERTIFICATE
                  </Text>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: cert ? '#fff' : C.text, marginTop: 4 }}>
                    {meta.name[nl]}
                  </Text>
                  <Text style={{ fontSize: 13, color: cert ? '#F0F9FF' : C.sub, marginTop: 2 }}>
                    {cert
                      ? `${cert.learnerName || name} · ${cert.score}% · ${cert.issuedAt.slice(0, 10)}`
                      : nl === 'id'
                        ? 'Lulus Ujian Akhir Total Bab 150 untuk membuka sertifikat'
                        : 'Pass the Chapter 150 Final Comprehensive Exam to unlock'}
                  </Text>
                </View>
                {cert ? (
                  <Mascot k="tiger_wave" width={64} bob={false} />
                ) : (
                  <Ionicons name="ribbon-outline" size={36} color={C.sub} />
                )}
              </LinearGradient>
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
