import * as BackgroundTask from 'expo-background-task'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { Platform } from 'react-native'

import { getPrices } from '@/features/guard/api'
import { $guards, $settings, patchGuard, reloadGuards } from '@/features/guard/store'
import { priceUsd, usd } from '@/features/guard/verdict'

export const GUARD_TASK = 'tailguard-guard-check'
export const ALERT_CHANNEL = 'guard-alerts'
const ALERT_COOLDOWN_MS = 30 * 60 * 1000

export interface GuardAlert {
  address: string
  symbol: string
  title: string
  body: string
}

// Compare each guarded token with the level it had when you started guarding it (or since the last alert).
export async function runGuardCheck(): Promise<GuardAlert[]> {
  reloadGuards()
  const guards = Object.values($guards.get())
  if (!guards.length) return []
  const { liquidityDropPct, priceDropPct } = $settings.get()
  const ticks = await getPrices(guards.map((g) => g.address))
  const now = Date.now()
  const alerts: GuardAlert[] = []

  for (const g of guards) {
    const t = ticks[g.address]
    if (!t) continue
    const liqDrop =
      g.baselineLiquidityUsd && t.liquidityUsd !== null
        ? ((g.baselineLiquidityUsd - t.liquidityUsd) / g.baselineLiquidityUsd) * 100
        : null
    const priceDrop =
      g.baselinePriceUsd && t.priceUsd !== null ? ((g.baselinePriceUsd - t.priceUsd) / g.baselinePriceUsd) * 100 : null
    const coolingDown = g.lastAlertAt !== null && now - g.lastAlertAt < ALERT_COOLDOWN_MS

    let alert: GuardAlert | null = null
    if (!coolingDown && liqDrop !== null && liqDrop >= liquidityDropPct) {
      alert = {
        address: g.address,
        symbol: g.symbol,
        title: `Liquidity pulled on ${g.symbol}`,
        body: `Pools fell ${liqDrop.toFixed(0)}%: ${usd(g.baselineLiquidityUsd)} to ${usd(t.liquidityUsd)}. Tap to check your exit.`,
      }
    } else if (!coolingDown && priceDrop !== null && priceDrop >= priceDropPct) {
      alert = {
        address: g.address,
        symbol: g.symbol,
        title: `${g.symbol} is down ${priceDrop.toFixed(0)}%`,
        body: `${priceUsd(g.baselinePriceUsd)} to ${priceUsd(t.priceUsd)} since you started guarding it. Tap to check your exit.`,
      }
    }

    patchGuard(g.address, {
      lastCheckedAt: now,
      lastLiquidityUsd: t.liquidityUsd,
      lastPriceUsd: t.priceUsd,
      ...(alert
        ? {
            // Re-arm from the new level so the next alert means a fresh drop.
            baselineLiquidityUsd: t.liquidityUsd,
            baselinePriceUsd: t.priceUsd,
            lastAlert: alert.title,
            lastAlertAt: now,
          }
        : {}),
    })
    if (alert) alerts.push(alert)
  }

  for (const a of alerts) {
    await Notifications.scheduleNotificationAsync({
      content: { body: a.body, data: { address: a.address }, title: a.title },
      trigger: Platform.OS === 'android' ? { channelId: ALERT_CHANNEL } : null,
    })
  }
  return alerts
}

TaskManager.defineTask(GUARD_TASK, async () => {
  try {
    await runGuardCheck()
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

// On launch: make the channel and keep background checks registered, but never prompt.
export async function prepareGuardAlerts(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ALERT_CHANNEL, {
      importance: AndroidImportance.HIGH,
      name: 'Guard alerts',
      vibrationPattern: [0, 250, 150, 250],
    })
  }
  if (!(await TaskManager.isTaskRegisteredAsync(GUARD_TASK))) {
    await BackgroundTask.registerTaskAsync(GUARD_TASK, { minimumInterval: 15 })
  }
}

// When the reason is obvious (the first guard, or the alerts-off banner): ask for notifications.
export async function setupGuardAlerts(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ALERT_CHANNEL, {
      importance: AndroidImportance.HIGH,
      name: 'Guard alerts',
      vibrationPattern: [0, 250, 150, 250],
    })
  }
  const current = await Notifications.getPermissionsAsync()
  const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted
  const registered = await TaskManager.isTaskRegisteredAsync(GUARD_TASK)
  if (!registered) {
    await BackgroundTask.registerTaskAsync(GUARD_TASK, { minimumInterval: 15 })
  }
  return granted
}
