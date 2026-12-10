import { atom } from 'nanostores'
import { createMMKV } from 'react-native-mmkv'

import type { Level } from '@/features/guard/verdict'

// Guarded tokens and recent scans live on the phone only.
const storage = createMMKV({ id: 'tailguard-guard' })

export interface Guard {
  address: string
  symbol: string
  name: string
  imageUrl: string | null
  level: Level | null
  addedAt: number
  baselinePriceUsd: number | null
  baselineLiquidityUsd: number | null
  lastPriceUsd: number | null
  lastLiquidityUsd: number | null
  lastCheckedAt: number | null
  lastAlertAt: number | null
  lastAlert: string | null
}

export interface RecentScan {
  address: string
  symbol: string
  name: string
  imageUrl: string | null
  level: Level
  at: number
}

export interface GuardSettings {
  liquidityDropPct: number
  priceDropPct: number
}

export const DEFAULT_SETTINGS: GuardSettings = { liquidityDropPct: 30, priceDropPct: 25 }
export const FREE_GUARD_LIMIT = 10

function read<T>(key: string, fallback: T): T {
  try {
    const raw = storage.getString(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const $guards = atom<Record<string, Guard>>(read('guards', {}))
export const $recents = atom<RecentScan[]>(read('recents', []))
export const $settings = atom<GuardSettings>({ ...DEFAULT_SETTINGS, ...read('settings', {}) })

// The wallet that signed in with Solana (proved ownership) and when.
export const $verified = atom<{ address: string; at: number } | null>(read('verified', null))

$guards.listen((v) => storage.set('guards', JSON.stringify(v)))
$recents.listen((v) => storage.set('recents', JSON.stringify(v)))
$settings.listen((v) => storage.set('settings', JSON.stringify(v)))
$verified.listen((v) => storage.set('verified', JSON.stringify(v)))

// The background task runs in a fresh JS context: always re-read before acting.
export function reloadGuards() {
  $guards.set(read('guards', {}))
  $settings.set({ ...DEFAULT_SETTINGS, ...read('settings', {}) })
}

export function addGuard(g: Omit<Guard, 'addedAt' | 'lastCheckedAt' | 'lastAlertAt' | 'lastAlert' | 'lastPriceUsd' | 'lastLiquidityUsd'>) {
  const now = Date.now()
  $guards.set({
    ...$guards.get(),
    [g.address]: {
      ...g,
      addedAt: now,
      lastAlert: null,
      lastAlertAt: null,
      lastCheckedAt: now,
      lastLiquidityUsd: g.baselineLiquidityUsd,
      lastPriceUsd: g.baselinePriceUsd,
    },
  })
}

export function removeGuard(address: string) {
  const next = { ...$guards.get() }
  delete next[address]
  $guards.set(next)
}

export function patchGuard(address: string, patch: Partial<Guard>) {
  const current = $guards.get()[address]
  if (!current) return
  $guards.set({ ...$guards.get(), [address]: { ...current, ...patch } })
}

export function addRecent(scan: Omit<RecentScan, 'at'>) {
  const rest = $recents.get().filter((r) => r.address !== scan.address)
  $recents.set([{ ...scan, at: Date.now() }, ...rest].slice(0, 12))
}

export function setSettings(patch: Partial<GuardSettings>) {
  $settings.set({ ...$settings.get(), ...patch })
}
