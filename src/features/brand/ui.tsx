import { LinearGradient } from 'expo-linear-gradient'
import { type ReactNode, useEffect } from 'react'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { ActivityIndicator, Pressable, Text, type TextProps, View, type ViewStyle } from 'react-native'

import { C, F } from '@/features/brand/theme'

// Text styles
export function Display({ style, ...p }: TextProps) {
  return <Text {...p} style={[{ color: C.text, fontFamily: F.display, fontSize: 32, letterSpacing: -1, lineHeight: 36 }, style]} />
}
export function Title({ style, ...p }: TextProps) {
  return <Text {...p} style={[{ color: C.text, fontFamily: F.display, fontSize: 19, letterSpacing: -0.3 }, style]} />
}
export function Body({ style, ...p }: TextProps) {
  return <Text {...p} style={[{ color: C.muted, fontFamily: F.body, fontSize: 14.5, lineHeight: 21 }, style]} />
}
export function Label({ style, ...p }: TextProps) {
  return (
    <Text
      {...p}
      style={[{ color: C.faint, fontFamily: F.displayMed, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase' }, style]}
    />
  )
}

// Glass: a translucent pane over the ambient ground, a lit top edge and a soft inner sheen.
export function Surface({
  children,
  style,
  tint,
  padded = true,
  radius = 26,
}: {
  children: ReactNode
  style?: ViewStyle
  tint?: string
  padded?: boolean
  radius?: number
}) {
  return (
    <View
      style={[
        {
          backgroundColor: tint ? `${tint}10` : C.glass,
          borderColor: tint ? `${tint}38` : C.hairline,
          borderRadius: radius,
          borderTopColor: tint ? `${tint}70` : C.hairlineHi,
          borderWidth: 1,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <LinearGradient
        colors={tint ? [`${tint}22`, `${tint}00`] : ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0)']}
        end={{ x: 0.5, y: 0.6 }}
        pointerEvents="none"
        start={{ x: 0.5, y: 0 }}
        style={{ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }}
      />
      <View style={padded ? { gap: 12, padding: 20 } : undefined}>{children}</View>
    </View>
  )
}

type BtnKind = 'primary' | 'ghost' | 'danger'

export function Btn({
  children,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  icon,
  style,
  compact,
}: {
  children: string
  onPress?: () => void
  kind?: BtnKind
  disabled?: boolean
  loading?: boolean
  icon?: ReactNode
  style?: ViewStyle
  compact?: boolean
}) {
  const bg = kind === 'primary' ? C.lime : kind === 'danger' ? C.danger : C.glassHi
  const fg = kind === 'primary' ? C.limeInk : kind === 'danger' ? '#fff' : C.text
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignItems: 'center',
          backgroundColor: bg,
          borderColor: kind === 'ghost' ? C.hairlineHi : 'rgba(255,255,255,0.25)',
          borderRadius: 18,
          borderWidth: kind === 'ghost' ? 1 : 0,
          flexDirection: 'row',
          gap: 10,
          justifyContent: 'center',
          opacity: disabled ? 0.4 : pressed ? 0.88 : 1,
          overflow: 'hidden',
          paddingHorizontal: compact ? 16 : 20,
          paddingVertical: compact ? 11 : 16,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      {kind !== 'ghost' ? (
        <LinearGradient
          colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']}
          end={{ x: 0.5, y: 0.55 }}
          pointerEvents="none"
          start={{ x: 0.5, y: 0 }}
          style={{ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }}
        />
      ) : null}
      {loading ? <ActivityIndicator color={fg} /> : icon}
      <Text style={{ color: fg, fontFamily: F.display, fontSize: compact ? 14.5 : 16, letterSpacing: -0.2 }}>{children}</Text>
    </Pressable>
  )
}

// A segmented choice (25% / 50% / 100%, $100 / $500 / $2,000).
export function Segments<T extends string | number>({
  options,
  value,
  onPick,
  format = (v) => String(v),
  color = C.lime,
}: {
  options: T[]
  value: T | null
  onPick: (v: T) => void
  format?: (v: T) => string
  color?: string
}) {
  return (
    <View
      style={{
        backgroundColor: 'rgba(0,0,0,0.35)',
        borderColor: C.hairline,
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 4,
        padding: 4,
      }}
    >
      {options.map((o) => {
        const on = o === value
        return (
          <Pressable
            key={String(o)}
            onPress={() => onPick(o)}
            style={{ alignItems: 'center', backgroundColor: on ? color : 'transparent', borderRadius: 12, flex: 1, paddingVertical: 11 }}
          >
            <Text style={{ color: on ? (color === C.lime ? C.limeInk : '#fff') : C.muted, fontFamily: F.display, fontSize: 14.5 }}>
              {format(o)}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

// A thin bar with a filled share; the fill grows to its value.
export function Meter({ value, color, height = 8, delay = 0 }: { value: number; color: string; height?: number; delay?: number }) {
  const v = Math.max(0, Math.min(1, value))
  const w = useSharedValue(0)
  useEffect(() => {
    w.value = withDelay(delay, withTiming(v > 0 ? Math.max(v, 0.015) : 0, { duration: 700, easing: Easing.out(Easing.cubic) }))
  }, [v, delay, w])
  const fill = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }))
  return (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: height, height, overflow: 'hidden' }}>
      <Animated.View style={[{ backgroundColor: color, borderRadius: height, height }, fill]} />
    </View>
  )
}
