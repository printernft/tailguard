import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Image, Linking, Pressable, Text, View } from 'react-native'

import { LinearGradient } from 'expo-linear-gradient'

import { C, F, tokenHue } from '@/features/brand/theme'
import { Label } from '@/features/brand/ui'
import type { Level } from '@/features/guard/verdict'

export const LEVEL_COLOR: Record<Level, string> = {
  caution: C.caution,
  clear: C.clear,
  danger: C.danger,
}

export const LEVEL_LABEL: Record<Level, string> = {
  caution: 'Caution',
  clear: 'Clear',
  danger: 'Danger',
}

const LEVEL_ICON: Record<Level, keyof typeof Ionicons.glyphMap> = {
  caution: 'alert-circle',
  clear: 'shield-checkmark',
  danger: 'skull',
}

export function LevelPill({ level, size = 'sm' }: { level: Level; size?: 'sm' | 'lg' }) {
  const color = LEVEL_COLOR[level]
  const big = size === 'lg'
  return (
    <View
      style={{
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: `${color}1F`,
        borderColor: `${color}55`,
        borderRadius: 999,
        borderWidth: 1,
        flexDirection: 'row',
        gap: big ? 8 : 5,
        paddingHorizontal: big ? 14 : 9,
        paddingVertical: big ? 7 : 4,
      }}
    >
      <Ionicons color={color} name={LEVEL_ICON[level]} size={big ? 16 : 12} />
      <Text style={{ color, fontFamily: F.display, fontSize: big ? 15 : 12, letterSpacing: big ? 0.6 : 0.3 }}>
        {big ? LEVEL_LABEL[level].toUpperCase() : LEVEL_LABEL[level]}
      </Text>
    </View>
  )
}

// Required on every screen that shows Coingecko API data.
export function CoingeckoAttribution() {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => void Linking.openURL('https://www.coingecko.com/en/api')}
      style={{ alignItems: 'center', flexDirection: 'row', gap: 5, justifyContent: 'center', paddingVertical: 14 }}
    >
      <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12 }}>Data by</Text>
      <Text style={{ color: C.coingecko, fontFamily: F.display, fontSize: 12 }}>CoinGecko API</Text>
    </Pressable>
  )
}

// The logo CDN behind many Coingecko onchain images answers 403 to Android's default (okhttp) user agent.
const LOGO_HEADERS = { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' }

export function TokenAvatar({ uri, symbol, size = 40 }: { uri: string | null; symbol: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  if (uri && !failed) {
    return (
      <Image
        onError={() => setFailed(true)}
        source={{ headers: LOGO_HEADERS, uri }}
        style={{ backgroundColor: C.surfaceHi, borderColor: C.hairline, borderRadius: size / 2, borderWidth: 1, height: size, width: size }}
      />
    )
  }
  const hue = tokenHue(symbol)
  return (
    <View style={{ borderRadius: size / 2, height: size, overflow: 'hidden', width: size }}>
      <LinearGradient
        colors={[`hsl(${hue}, 70%, 58%)`, `hsl(${(hue + 40) % 360}, 65%, 32%)`]}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={{ alignItems: 'center', flex: 1, justifyContent: 'center' }}
      >
        <Text style={{ color: 'rgba(255,255,255,0.95)', fontFamily: F.display, fontSize: size * 0.42, letterSpacing: -0.5 }}>
          {symbol.replace(/[^A-Za-z0-9]/g, '').slice(0, 1).toUpperCase() || '?'}
        </Text>
      </LinearGradient>
    </View>
  )
}

export function Stat({ label, value, hint, color }: { label: string; value: string; hint?: string; color?: string }) {
  return (
    <View
      style={{
        backgroundColor: C.surface,
        borderColor: C.hairline,
        borderRadius: 18,
        borderTopColor: C.hairlineHi,
        borderWidth: 1,
        flex: 1,
        gap: 6,
        minWidth: '46%',
        padding: 14,
      }}
    >
      <Label>{label}</Label>
      <Text style={{ color: color ?? C.text, fontFamily: F.display, fontSize: 22, letterSpacing: -0.5 }}>{value}</Text>
      {hint ? <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12 }}>{hint}</Text> : null}
    </View>
  )
}

export function Change({ value, size = 13 }: { value: number | null; size?: number }) {
  if (value === null || !Number.isFinite(value)) {
    return <Text style={{ color: C.faint, fontFamily: F.displayMed, fontSize: size }}>n/a</Text>
  }
  const up = value >= 0
  return (
    <Text style={{ color: up ? C.clear : C.danger, fontFamily: F.display, fontSize: size }}>
      {up ? '+' : ''}
      {value.toFixed(Math.abs(value) < 10 ? 1 : 0)}%
    </Text>
  )
}

export function SectionTitle({ children }: { children: string }) {
  return <Label>{children}</Label>
}

export function shortAddress(a: string) {
  return `${a.slice(0, 4)}...${a.slice(-4)}`
}
