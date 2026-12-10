import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Image, Linking, Pressable, Text, View } from 'react-native'

import type { Level } from '@/features/guard/verdict'

export const LEVEL_COLOR: Record<Level, string> = {
  caution: '#F59E0B',
  clear: '#22C55E',
  danger: '#EF4444',
}

export const LEVEL_LABEL: Record<Level, string> = {
  caution: 'Caution',
  clear: 'Clear',
  danger: 'Danger',
}

const LEVEL_ICON: Record<Level, keyof typeof Ionicons.glyphMap> = {
  caution: 'warning',
  clear: 'shield-checkmark',
  danger: 'skull',
}

export function LevelPill({ level, size = 'sm' }: { level: Level; size?: 'sm' | 'lg' }) {
  const color = LEVEL_COLOR[level]
  const big = size === 'lg'
  return (
    <View
      className={big ? 'flex-row items-center gap-2 self-start rounded-full px-4 py-2' : 'flex-row items-center gap-1 rounded-full px-2 py-1'}
      style={{ backgroundColor: `${color}22`, borderColor: `${color}66`, borderWidth: 1 }}
    >
      <Ionicons color={color} name={LEVEL_ICON[level]} size={big ? 18 : 12} />
      <Text className={big ? 'text-base font-bold' : 'text-xs font-semibold'} style={{ color }}>
        {LEVEL_LABEL[level]}
      </Text>
    </View>
  )
}

// Required on every screen that shows Coingecko API data.
export function CoingeckoAttribution() {
  return (
    <Pressable
      accessibilityRole="link"
      className="flex-row items-center justify-center gap-1 py-3"
      onPress={() => void Linking.openURL('https://www.coingecko.com/en/api')}
    >
      <Text className="text-xs text-neutral-500">Data by</Text>
      <Text className="text-xs font-semibold text-[#8DC63F]">CoinGecko API</Text>
    </Pressable>
  )
}

export function TokenAvatar({ uri, symbol, size = 40 }: { uri: string | null; symbol: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  if (uri && !failed) {
    return (
      <Image
        onError={() => setFailed(true)}
        source={{ uri }}
        style={{ borderRadius: size / 2, height: size, width: size }}
      />
    )
  }
  return (
    <View
      className="items-center justify-center bg-neutral-200 dark:bg-neutral-800"
      style={{ borderRadius: size / 2, height: size, width: size }}
    >
      <Text className="font-bold text-neutral-600 dark:text-neutral-300" style={{ fontSize: size / 3 }}>
        {symbol.slice(0, 3).toUpperCase()}
      </Text>
    </View>
  )
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View className="min-w-[46%] flex-1 gap-1 rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-900">
      <Text className="text-xs uppercase tracking-wide text-neutral-500">{label}</Text>
      <Text className="text-lg font-bold text-neutral-900 dark:text-neutral-50">{value}</Text>
      {hint ? <Text className="text-xs text-neutral-500">{hint}</Text> : null}
    </View>
  )
}

export function Change({ value }: { value: number | null }) {
  if (value === null || !Number.isFinite(value)) return <Text className="text-sm text-neutral-500">n/a</Text>
  const up = value >= 0
  return (
    <Text className="text-sm font-semibold" style={{ color: up ? '#22C55E' : '#EF4444' }}>
      {up ? '+' : ''}
      {value.toFixed(Math.abs(value) < 10 ? 1 : 0)}%
    </Text>
  )
}

export function SectionTitle({ children }: { children: string }) {
  return <Text className="text-sm font-semibold uppercase tracking-wide text-neutral-500">{children}</Text>
}

export function shortAddress(a: string) {
  return `${a.slice(0, 4)}...${a.slice(-4)}`
}
