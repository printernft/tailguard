import { LinearGradient } from 'expo-linear-gradient'
import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, Text, type TextProps, View, type ViewStyle } from 'react-native'

import { C, F } from '@/features/brand/theme'

// Text styles
export function Display({ style, ...p }: TextProps) {
  return <Text {...p} style={[{ color: C.text, fontFamily: F.display, fontSize: 34, letterSpacing: -0.8, lineHeight: 38 }, style]} />
}
export function Title({ style, ...p }: TextProps) {
  return <Text {...p} style={[{ color: C.text, fontFamily: F.display, fontSize: 20, letterSpacing: -0.3 }, style]} />
}
export function Body({ style, ...p }: TextProps) {
  return <Text {...p} style={[{ color: C.muted, fontFamily: F.body, fontSize: 15, lineHeight: 21 }, style]} />
}
export function Label({ style, ...p }: TextProps) {
  return (
    <Text
      {...p}
      style={[{ color: C.faint, fontFamily: F.displayMed, fontSize: 11.5, letterSpacing: 1.4, textTransform: 'uppercase' }, style]}
    />
  )
}
export function Num({ style, ...p }: TextProps) {
  return <Text {...p} style={[{ color: C.text, fontFamily: F.display, fontSize: 22, letterSpacing: -0.4 }, style]} />
}

// A surface with depth: a soft top-down gradient and a brighter hairline along the top edge.
export function Surface({
  children,
  style,
  tint,
  padded = true,
}: {
  children: ReactNode
  style?: ViewStyle
  tint?: string
  padded?: boolean
}) {
  return (
    <View
      style={[
        {
          borderColor: tint ? `${tint}55` : C.hairline,
          borderRadius: 22,
          borderTopColor: tint ? `${tint}88` : C.hairlineHi,
          borderWidth: 1,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <LinearGradient
        colors={tint ? [`${tint}26`, `${tint}0A`] : [C.surfaceHi, C.surface]}
        end={{ x: 0.5, y: 1 }}
        start={{ x: 0.5, y: 0 }}
        style={{ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }}
      />
      <View style={padded ? { gap: 12, padding: 18 } : undefined}>{children}</View>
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
}: {
  children: string
  onPress?: () => void
  kind?: BtnKind
  disabled?: boolean
  loading?: boolean
  icon?: ReactNode
  style?: ViewStyle
}) {
  const bg = kind === 'primary' ? C.lime : kind === 'danger' ? C.danger : 'transparent'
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
          borderColor: kind === 'ghost' ? C.hairlineHi : bg,
          borderRadius: 16,
          borderWidth: 1,
          flexDirection: 'row',
          gap: 10,
          justifyContent: 'center',
          opacity: disabled ? 0.4 : 1,
          paddingHorizontal: 18,
          paddingVertical: 15,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon}
      <Text style={{ color: fg, fontFamily: F.display, fontSize: 16, letterSpacing: -0.2 }}>{children}</Text>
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
    <View style={{ backgroundColor: C.ink2, borderColor: C.hairline, borderRadius: 14, borderWidth: 1, flexDirection: 'row', padding: 4 }}>
      {options.map((o) => {
        const on = o === value
        return (
          <Pressable
            key={String(o)}
            onPress={() => onPick(o)}
            style={{ alignItems: 'center', backgroundColor: on ? color : 'transparent', borderRadius: 10, flex: 1, paddingVertical: 10 }}
          >
            <Text style={{ color: on ? C.limeInk : C.muted, fontFamily: F.display, fontSize: 14.5 }}>{format(o)}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
