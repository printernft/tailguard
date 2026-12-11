import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'

import { C, F } from '@/features/brand/theme'
import type { Level } from '@/features/guard/verdict'
import { LEVEL_COLOR } from '@/features/guard/ui'

// Clear, Caution, Danger as three steps; they light one after another up to the level.
export function RiskSteps({ level }: { level: Level }) {
  const steps: Level[] = ['clear', 'caution', 'danger']
  const at = steps.indexOf(level)
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {steps.map((s, i) => (
        <Step color={LEVEL_COLOR[level]} delay={200 + i * 160} key={s} lit={i <= at} strong={i === at} />
      ))}
    </View>
  )
}

function Step({ lit, strong, color, delay }: { lit: boolean; strong: boolean; color: string; delay: number }) {
  const w = useSharedValue(0)
  useEffect(() => {
    w.value = lit ? withDelay(delay, withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) })) : 0
  }, [lit, delay, w])
  const fill = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }))
  return (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 4, flex: 1, height: 6, overflow: 'hidden' }}>
      <Animated.View style={[{ backgroundColor: color, height: 6, opacity: strong ? 1 : 0.45 }, fill]} />
    </View>
  )
}

// GT Score as a ring, 0 to 100; it draws to the score.
const ACircle = Animated.createAnimatedComponent(Circle)

export function ScoreRing({ score, size = 76 }: { score: number | null; size?: number }) {
  const r = size / 2 - 6
  const c = 2 * Math.PI * r
  const v = score === null ? 0 : Math.max(0, Math.min(100, score)) / 100
  const color = score === null ? C.faint : score >= 60 ? C.clear : score >= 30 ? C.caution : C.danger
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = withDelay(250, withTiming(v, { duration: 900, easing: Easing.out(Easing.cubic) }))
  }, [v, p])
  const props = useAnimatedProps(() => ({ strokeDasharray: [c * p.value, c] }))
  return (
    <View style={{ alignItems: 'center', height: size, justifyContent: 'center', width: size }}>
      <Svg height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }} width={size}>
        <Circle cx={size / 2} cy={size / 2} fill="none" r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={7} />
        <ACircle animatedProps={props} cx={size / 2} cy={size / 2} fill="none" r={r} stroke={color} strokeLinecap="round" strokeWidth={7} />
      </Svg>
      <Text style={{ color: C.text, fontFamily: F.display, fontSize: size * 0.28 }}>{score === null ? 'n/a' : Math.round(score)}</Text>
    </View>
  )
}

const FINDING_ICON: [RegExp, keyof typeof Ionicons.glyphMap][] = [
  [/print more/i, 'print'],
  [/freeze/i, 'snow'],
  [/honeypot/i, 'bug'],
  [/market cap/i, 'resize'],
  [/liquidity|pool data/i, 'water'],
  [/wallets own|concentrated/i, 'people'],
  [/developer/i, 'code-slash'],
  [/few holders/i, 'person'],
  [/brand new/i, 'time'],
  [/dumping|falling/i, 'trending-down'],
  [/sellers/i, 'swap-vertical'],
  [/gt score/i, 'speedometer'],
  [/no red flags/i, 'shield-checkmark'],
]

export function FindingIcon({ title, level }: { title: string; level: Level }) {
  const name = FINDING_ICON.find(([re]) => re.test(title))?.[1] ?? 'alert-circle'
  const color = LEVEL_COLOR[level]
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: `${color}1A`,
        borderColor: `${color}40`,
        borderRadius: 13,
        borderWidth: 1,
        height: 38,
        justifyContent: 'center',
        width: 38,
      }}
    >
      <Ionicons color={color} name={name} size={18} />
    </View>
  )
}
