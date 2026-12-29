// Single unified 6-Node + Segmented Circular Progress Ring + Final Lucky Pouch (복주머니) roadmap component.
// Used identically for ALL chapters (basic Hangul Ch. 1–2 through Ch. 150) — zero chapter-type branching.
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Rect } from 'react-native-svg';
import { useLayoutMode } from './DeviceFrame';
import { C, shadow } from '../theme';
import type { ChapterNodeData, ChapterNodeIcon, NL } from '../types';
import { Img, Tap } from '../ui';

const ND = Platform.OS !== 'web';
const ROW_H = 160;
const MAP_TOP = 104;

const NODE_PALETTE: { bg: string; ring: string; border: string; iconColor: string }[] = [
  { bg: '#E6F4FE', ring: '#5A9FD6', border: '#B8DDF8', iconColor: '#3B82C4' }, // 1. 반짝이는 책 (개념 A)
  { bg: '#E9F8F1', ring: '#45B874', border: '#A7E6C1', iconColor: '#2E9659' }, // 2. 퍼즐 조각 (드릴 A)
  { bg: '#EEF2FF', ring: '#6874C8', border: '#C7D2FE', iconColor: '#4F5BB8' }, // 3. 말풍선 (개념 B)
  { bg: '#FFF7E8', ring: '#F4A950', border: '#FCD9A4', iconColor: '#D48224' }, // 4. 번개 (드릴 B)
  { bg: '#F3EEFC', ring: '#8B6FD4', border: '#D7C7FA', iconColor: '#6D4EC2' }, // 5. 나침반 (믹스 복습)
  { bg: '#FFF0F5', ring: '#EC6A91', border: '#FBC5D6', iconColor: '#D64572' }, // 6. 슬레이트 클래퍼보드 (실전 대화)
];

/** Converts polar angle (degrees, 0 = right, -90 = top) to Cartesian SVG coordinates. */
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/** Builds an SVG arc path string from `startDeg` clockwise to `endDeg`. */
function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

/** Original Jalan Korea vector icons for the 6 unified roadmap nodes (24x24 viewBox). */
function JalanNodeIcon({ icon, size = 36, color }: { icon: ChapterNodeIcon; size?: number; color: string }) {
  switch (icon) {
    case 'book_sparkle':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M2.5 7.5C2.5 6.67 3.17 6 4 6H8.6C10.2 6 11.4 6.8 12 8C12.6 6.8 13.8 6 15.4 6H20C20.83 6 21.5 6.67 21.5 7.5V18C21.5 18.83 20.83 19.5 20 19.5H14.8C13.55 19.5 12.6 20.05 12 20.9C11.4 20.05 10.45 19.5 9.2 19.5H4C3.17 19.5 2.5 18.83 2.5 18V7.5Z"
            stroke={color}
            strokeWidth={1.9}
            strokeLinejoin="round"
            fill={color}
            fillOpacity={0.14}
          />
          <Line x1={12} y1={8} x2={12} y2={20.5} stroke={color} strokeWidth={1.9} strokeLinecap="round" />
          <Line x1={5.5} y1={10.5} x2={9.4} y2={10.5} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={5.5} y1={13.5} x2={8.8} y2={13.5} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={14.6} y1={10.5} x2={18.5} y2={10.5} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={15.2} y1={13.5} x2={18.5} y2={13.5} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
          <Path
            d="M17.2 1.2L17.95 3.15L19.9 3.9L17.95 4.65L17.2 6.6L16.45 4.65L14.5 3.9L16.45 3.15L17.2 1.2Z"
            fill={color}
          />
          <Circle cx={12.3} cy={3.4} r={1} fill={color} opacity={0.75} />
        </Svg>
      );

    case 'puzzle':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M10.2 3.2C11.4 3.2 12.2 4.1 12.2 5.2C12.2 5.7 12.02 6.12 11.75 6.45H16.2C17.08 6.45 17.8 7.17 17.8 8.05V11.2C18.18 10.95 18.62 10.8 19.1 10.8C20.43 10.8 21.5 11.87 21.5 13.2C21.5 14.53 20.43 15.6 19.1 15.6C18.62 15.6 18.18 15.45 17.8 15.2V18.8C17.8 19.68 17.08 20.4 16.2 20.4H12.9C13.08 20.08 13.18 19.72 13.18 19.32C13.18 18.08 12.18 17.08 10.94 17.08C9.7 17.08 8.7 18.08 8.7 19.32C8.7 19.72 8.8 20.08 8.98 20.4H5.2C4.32 20.4 3.6 19.68 3.6 18.8V14.7C3.92 14.88 4.28 14.98 4.68 14.98C5.92 14.98 6.92 13.98 6.92 12.74C6.92 11.5 5.92 10.5 4.68 10.5C4.28 10.5 3.92 10.6 3.6 10.78V8.05C3.6 7.17 4.32 6.45 5.2 6.45H8.65C8.38 6.12 8.2 5.7 8.2 5.2C8.2 4.1 9 3.2 10.2 3.2Z"
            stroke={color}
            strokeWidth={1.85}
            strokeLinejoin="round"
            fill={color}
            fillOpacity={0.18}
          />
        </Svg>
      );

    case 'speech':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4.2 12C4.2 7.7 7.8 4.3 12.3 4.3C16.8 4.3 20.4 7.7 20.4 12C20.4 16.3 16.8 19.7 12.3 19.7C10.95 19.7 9.68 19.38 8.55 18.82L4.2 20.1L5.48 16.12C4.67 14.92 4.2 13.51 4.2 12Z"
            stroke={color}
            strokeWidth={1.9}
            strokeLinejoin="round"
            fill={color}
            fillOpacity={0.15}
          />
          <Circle cx={8.9} cy={12} r={1.25} fill={color} />
          <Circle cx={12.3} cy={12} r={1.25} fill={color} />
          <Circle cx={15.7} cy={12} r={1.25} fill={color} />
        </Svg>
      );

    case 'zap':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M13.6 2.5L5.2 13.2H11.6L10.4 21.5L18.8 10.8H12.4L13.6 2.5Z"
            stroke={color}
            strokeWidth={1.9}
            strokeLinejoin="round"
            fill={color}
            fillOpacity={0.28}
          />
        </Svg>
      );

    case 'compass':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.9} fill={color} fillOpacity={0.12} />
          <Line x1={12} y1={4.6} x2={12} y2={6.2} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={12} y1={17.8} x2={12} y2={19.4} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={4.6} y1={12} x2={6.2} y2={12} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={17.8} y1={12} x2={19.4} y2={12} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
          <Polygon points="15.8,8.2 13.3,13.3 8.2,15.8 10.7,10.7" fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
          <Polygon points="15.8,8.2 13.3,13.3 10.7,10.7" fill={color} />
          <Circle cx={12} cy={12} r={1.1} fill="#fff" />
        </Svg>
      );

    case 'clapperboard':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect
            x={3.2}
            y={9.5}
            width={17.6}
            height={11}
            rx={2.2}
            stroke={color}
            strokeWidth={1.85}
            fill={color}
            fillOpacity={0.15}
          />
          <Path
            d="M3.2 9.5L4.1 5.6C4.3 4.75 5.15 4.2 6 4.4L19.9 7.45C20.75 7.65 21.3 8.5 21.1 9.35L20.8 10.5H3.2V9.5Z"
            stroke={color}
            strokeWidth={1.75}
            strokeLinejoin="round"
            fill={color}
            fillOpacity={0.22}
          />
          <Line x1={7.8} y1={4.9} x2={6.8} y2={9.8} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={12.3} y1={5.9} x2={11.3} y2={10.1} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={16.8} y1={6.9} x2={15.8} y2={10.2} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={6.8} y1={13.4} x2={17.2} y2={13.4} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={6.8} y1={16.8} x2={12.8} y2={16.8} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
        </Svg>
      );
  }
}

/** Korean traditional lucky pouch (복주머니) reward icon. */
function BokjumeoniIcon({
  size = 54,
  state,
}: {
  size?: number;
  state: 'locked' | 'ready' | 'claimed';
}) {
  const pouchMain = state === 'claimed' ? '#22C55E' : state === 'ready' ? '#E11D48' : '#94A3B8';
  const pouchShade = state === 'claimed' ? '#16A34A' : state === 'ready' ? '#BE123C' : '#64748B';
  const cord = state === 'claimed' ? '#FCD34D' : state === 'ready' ? '#F59E0B' : '#CBD5E1';
  const neckFill = state === 'claimed' ? '#86EFAC' : state === 'ready' ? '#FDA4AF' : '#CBD5E1';

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path
        d="M16 14C14.5 10.5 16.5 7 19.5 8.5C21 5.5 27 5.5 28.5 8.5C31.5 7 33.5 10.5 32 14L29 17.5H19L16 14Z"
        fill={neckFill}
        stroke={pouchShade}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Line x1={21.5} y1={9.5} x2={22.2} y2={16.5} stroke={pouchShade} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
      <Line x1={26.5} y1={9.5} x2={25.8} y2={16.5} stroke={pouchShade} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
      <Path
        d="M19 17.5H29C35.8 20.8 40.5 27.2 39.2 34.4C38.1 40.3 31.8 43.2 24 43.2C16.2 43.2 9.9 40.3 8.8 34.4C7.5 27.2 12.2 20.8 19 17.5Z"
        fill={pouchMain}
        stroke={pouchShade}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <Path
        d="M13.5 31C13 26.8 15.6 22.8 19.3 20.6"
        stroke="#FFFFFF"
        strokeWidth={2.2}
        strokeLinecap="round"
        opacity={0.38}
      />
      <Path
        d="M18.2 17.6C14 14.8 11.2 17.4 13.6 19.6C15.2 21 17.5 19.6 19.6 18.2"
        stroke={cord}
        strokeWidth={2.4}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M29.8 17.6C34 14.8 36.8 17.4 34.4 19.6C32.8 21 30.5 19.6 28.4 18.2"
        stroke={cord}
        strokeWidth={2.4}
        strokeLinecap="round"
        fill="none"
      />
      <Rect x={17.5} y={16.2} width={13} height={3.6} rx={1.8} fill={cord} stroke={pouchShade} strokeWidth={1.1} />
      <Line x1={21.5} y1={19.8} x2={19.4} y2={25.2} stroke={cord} strokeWidth={2.1} strokeLinecap="round" />
      <Line x1={26.5} y1={19.8} x2={28.6} y2={25.2} stroke={cord} strokeWidth={2.1} strokeLinecap="round" />
      <Circle cx={19.1} cy={26} r={1.8} fill={cord} />
      <Circle cx={28.9} cy={26} r={1.8} fill={cord} />
      <Polygon points="24,25.5 30.2,32 24,38.5 17.8,32" fill={cord} opacity={0.95} />
      <Polygon points="24,28 27.6,32 24,36 20.4,32" fill={pouchMain} opacity={0.32} />
      <Circle cx={24} cy={32} r={1.8} fill="#FFFBEB" opacity={0.92} />
    </Svg>
  );
}

function TigerHop() {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0, duration: 500, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        Animated.delay(350),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -9] }) }] }}>
      <Img k="tiger_hop" width={82} />
    </Animated.View>
  );
}

function NodePulse({ on, children }: { on: boolean; children: React.ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!on) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, v]);
  if (!on) return <>{children}</>;
  return (
    <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }] }}>
      {children}
    </Animated.View>
  );
}

/** Segmented Circular Progress Ring (분할형 원형 진행 바). */
function SegmentedProgressRing({
  size,
  strokeWidth,
  completedSegments,
  totalSegments,
  color,
  trackColor = '#DCECF8',
  children,
}: {
  size: number;
  strokeWidth: number;
  completedSegments: number;
  totalSegments: number;
  color: string;
  trackColor?: string;
  children: React.ReactNode;
}) {
  const total = Math.max(1, totalSegments);
  const done = Math.max(0, Math.min(total, completedSegments));
  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const gapDeg = total > 1 ? 14 : 0;
  const spanDeg = (360 - gapDeg * total) / total;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', left: 0, top: 0 }}>
        {total === 1 ? (
          <>
            <Circle
              cx={cx}
              cy={cy}
              r={r}
              stroke={trackColor}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {done >= 1 ? (
              <Circle
                cx={cx}
                cy={cy}
                r={r}
                stroke={color}
                strokeWidth={strokeWidth}
                fill="none"
              />
            ) : null}
          </>
        ) : (
          Array.from({ length: total }, (_, idx) => {
            const startDeg = -90 + idx * (spanDeg + gapDeg) + gapDeg / 2;
            const endDeg = startDeg + spanDeg;
            const lit = idx < done;
            return (
              <Path
                key={idx}
                d={describeArc(cx, cy, r, startDeg, endDeg)}
                stroke={lit ? color : trackColor}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                fill="none"
              />
            );
          })
        )}
      </Svg>
      {children}
    </View>
  );
}

export type UnifiedNodeMapProps = {
  data: ChapterNodeData;
  nl: NL;
  isAdmin?: boolean;
  onOpenStep: (stepIdx: number) => void;
  onLockedStep?: (stepIdx: number) => void;
  onClaimChest: () => void;
};

export function UnifiedNodeMap({
  data,
  nl,
  isAdmin = false,
  onOpenStep,
  onLockedStep,
  onClaimChest,
}: UnifiedNodeMapProps) {
  const { width: winW } = useLayoutMode();
  const [measuredW, setMeasuredW] = useState(0);
  const w = measuredW || Math.max(320, winW - 24);

  const totalStops = 7; // Always 6 learning nodes + 1 Korean lucky pouch reward
  const H = MAP_TOP + totalStops * ROW_H + 38;
  const completedNodesCount = data.nodes.filter((n) => n.isDone).length;
  const { rewardChest } = data;
  const pouchState: 'locked' | 'ready' | 'claimed' = rewardChest.isClaimed
    ? 'claimed'
    : rewardChest.isReady
      ? 'ready'
      : 'locked';

  const pts = Array.from({ length: totalStops }, (_, i) => ({
    x: i === 6 ? w * 0.5 : w * (i % 2 === 0 ? 0.29 : 0.71),
    y: MAP_TOP + i * ROW_H + 34,
  }));

  return (
    <View
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== measuredW) setMeasuredW(nextW);
      }}
      style={{ marginTop: 14, marginHorizontal: 12, height: H }}
    >
      {/* Optional ADMIN MODE indicator pill */}
      {isAdmin ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            alignSelf: 'center',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            backgroundColor: '#FEF3C7',
            borderWidth: 1.5,
            borderColor: '#F59E0B',
            borderRadius: 999,
            paddingHorizontal: 12,
            paddingVertical: 4,
            zIndex: 5,
            ...shadow,
          }}
        >
          <Ionicons name="shield-checkmark" size={14} color="#B45309" />
          <Text style={{ fontSize: 11, fontWeight: '900', color: '#B45309', letterSpacing: 0.4 }}>
            ADMIN MODE · ALL UNLOCKED
          </Text>
        </View>
      ) : null}

      {/* Subtle floating white clouds matching pastel sky-blue theme */}
      <Ionicons name="cloud" size={64} color="rgba(255,255,255,0.85)" style={{ position: 'absolute', left: -6, top: 220 }} />
      <Ionicons name="cloud" size={76} color="rgba(255,255,255,0.82)" style={{ position: 'absolute', right: -10, top: 400 }} />
      <Ionicons name="cloud" size={58} color="rgba(255,255,255,0.85)" style={{ position: 'absolute', left: -4, bottom: 185 }} />

      {w > 0 ? (
        <Svg width={w} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
          {pts.slice(0, -1).map((p, i) => {
            const q = pts[i + 1];
            const mx = (p.x + q.x) / 2;
            const lit = i < completedNodesCount || Boolean(data.nodes[i]?.isDone);
            return (
              <Path
                key={i}
                d={`M${p.x} ${p.y} C${mx} ${p.y} ${mx} ${q.y} ${q.x} ${q.y}`}
                stroke={lit ? '#8BC6F2' : '#DCECF8'}
                strokeWidth={5.5}
                strokeLinecap="round"
                fill="none"
              />
            );
          })}
        </Svg>
      ) : null}

      {w > 0
        ? data.nodes.map((node, i) => {
            const palette = NODE_PALETTE[i] ?? NODE_PALETTE[0];
            const locked = !isAdmin && node.isLocked;
            const iconColor = node.isDone ? C.green : locked ? C.muted : palette.iconColor;

            return (
              <Tap
                key={node.id}
                onPress={locked ? () => onLockedStep?.(node.index) : () => onOpenStep(node.index)}
                style={{ position: 'absolute', top: pts[i].y - 58, left: pts[i].x - 94, width: 188, alignItems: 'center' }}
              >
                <NodePulse on={node.isCurrent}>
                  <View style={{ opacity: locked ? 0.56 : 1, alignItems: 'center', justifyContent: 'center' }}>
                    <SegmentedProgressRing
                      size={104}
                      strokeWidth={7}
                      completedSegments={node.isDone ? node.totalSessions : node.completedSessions}
                      totalSegments={node.totalSessions}
                      color={node.isDone ? C.green : palette.ring}
                      trackColor={locked ? '#E6EFF7' : '#D9ECFB'}
                    >
                      <View
                        style={{
                          width: 82,
                          height: 82,
                          borderRadius: 41,
                          backgroundColor: node.isDone ? C.greenBg : node.isCurrent ? '#FFFFFF' : palette.bg,
                          borderWidth: 2.5,
                          borderColor: node.isDone ? C.greenLine : node.isCurrent ? palette.ring : palette.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                          ...shadow,
                        }}
                      >
                        <JalanNodeIcon icon={node.icon} size={38} color={iconColor} />
                      </View>
                    </SegmentedProgressRing>

                    {/* Status badge: checkmark / lock (hidden for admin) / session fraction pill */}
                    {node.isDone ? (
                      <View
                        style={{
                          position: 'absolute',
                          right: 2,
                          bottom: 2,
                          backgroundColor: '#fff',
                          borderRadius: 14,
                          padding: 1,
                        }}
                      >
                        <Ionicons name="checkmark-circle" size={26} color={C.green} />
                      </View>
                    ) : locked ? (
                      <View
                        style={{
                          position: 'absolute',
                          right: 4,
                          bottom: 4,
                          width: 26,
                          height: 26,
                          borderRadius: 13,
                          backgroundColor: '#fff',
                          alignItems: 'center',
                          justifyContent: 'center',
                          ...shadow,
                        }}
                      >
                        <Ionicons name="lock-closed" size={14} color={C.muted} />
                      </View>
                    ) : (
                      <View
                        style={{
                          position: 'absolute',
                          right: -2,
                          bottom: 2,
                          backgroundColor: node.isCurrent ? palette.ring : '#fff',
                          borderWidth: 1.5,
                          borderColor: palette.ring,
                          borderRadius: 11,
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          ...shadow,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: node.isCurrent ? '#fff' : palette.iconColor }}>
                          {node.completedSessions}/{node.totalSessions}
                        </Text>
                      </View>
                    )}
                  </View>
                </NodePulse>

                {node.isCurrent ? (
                  <View pointerEvents="none" style={{ position: 'absolute', top: -64, left: (188 - 82) / 2 }}>
                    <TigerHop />
                  </View>
                ) : null}

                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 13.5,
                    fontWeight: node.isCurrent || i === 5 ? '800' : '700',
                    color: node.isCurrent ? C.skyDark : locked ? C.muted : C.text,
                    textAlign: 'center',
                    marginTop: 6,
                  }}
                >
                  {i + 1}. {node.title}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 11.5, color: C.sub, textAlign: 'center', marginTop: 1 }}>
                  {node.subtitle}
                </Text>
              </Tap>
            );
          })
        : null}

      {/* Final Chapter Korean Lucky Pouch Reward (복주머니, Stop 7) — unified for every chapter */}
      {w > 0 ? (
        <Tap
          onPress={rewardChest.isUnlocked ? onClaimChest : () => onLockedStep?.(6)}
          style={{ position: 'absolute', top: pts[6].y - 54, left: pts[6].x - 98, width: 196, alignItems: 'center' }}
        >
          <NodePulse on={rewardChest.isReady}>
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 28,
                backgroundColor: rewardChest.isClaimed ? C.greenBg : rewardChest.isReady ? '#FFF7ED' : '#F1F5F9',
                borderWidth: 3,
                borderColor: rewardChest.isClaimed ? C.green : rewardChest.isReady ? '#F59E0B' : '#CBD5E1',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: rewardChest.isUnlocked ? 1 : 0.62,
                ...shadow,
              }}
            >
              <BokjumeoniIcon size={60} state={pouchState} />
              {rewardChest.isReady ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -10,
                    backgroundColor: '#E11D48',
                    borderRadius: 10,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#fff' }}>+{rewardChest.bonusXp} XP</Text>
                </View>
              ) : null}
              {rewardChest.isClaimed ? (
                <View
                  style={{
                    position: 'absolute',
                    right: -4,
                    bottom: -4,
                    backgroundColor: '#fff',
                    borderRadius: 14,
                    padding: 1,
                  }}
                >
                  <Ionicons name="checkmark-circle" size={24} color={C.green} />
                </View>
              ) : null}
            </View>
          </NodePulse>
          {rewardChest.isReady ? (
            <View pointerEvents="none" style={{ position: 'absolute', top: -66, left: (196 - 82) / 2 }}>
              <TigerHop />
            </View>
          ) : null}
          <Text
            numberOfLines={1}
            style={{
              fontSize: 13.5,
              fontWeight: '800',
              color: rewardChest.isClaimed ? C.green : rewardChest.isReady ? '#BE123C' : C.muted,
              textAlign: 'center',
              marginTop: 7,
            }}
          >
            {rewardChest.isClaimed
              ? (nl === 'id' ? 'Bokjumeoni Diklaim!' : 'Lucky Pouch Claimed!')
              : (nl === 'id' ? 'Hadiah Bokjumeoni' : 'Lucky Pouch Reward')}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 11.5, color: C.sub, textAlign: 'center' }}>
            {rewardChest.isClaimed
              ? (nl === 'id' ? 'Selesai 6/6 node' : 'All 6 nodes mastered')
              : rewardChest.isReady
                ? (nl === 'id' ? `Ketuk untuk klaim +${rewardChest.bonusXp} XP!` : `Tap to claim +${rewardChest.bonusXp} Bonus XP!`)
                : (nl === 'id' ? 'Selesaikan 6 node untuk membuka' : 'Finish all 6 nodes to unlock')}
          </Text>
        </Tap>
      ) : null}
    </View>
  );
}
