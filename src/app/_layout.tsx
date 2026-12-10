import '../global.css'
import '@/features/guard/monitor'

import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'
import { Stack } from 'expo-router/stack'
import { useEffect } from 'react'
import { AppState } from 'react-native'

import { AppProviders } from '@/features/core/data-access/app-providers'
import { runGuardCheck, setupGuardAlerts } from '@/features/guard/monitor'
import { useTheme } from '@/features/shell/data-access/use-theme'

export default function Layout() {
  return (
    <AppProviders>
      <GuardRuntime />
      <RootStack />
    </AppProviders>
  )
}

function RootStack() {
  const { navigationHeaderOptions } = useTheme()
  return (
    <Stack screenOptions={{ ...navigationHeaderOptions }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="token/[address]" options={{ title: 'Token check' }} />
      <Stack.Screen name="scan" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
    </Stack>
  )
}

// Alerts: open the token from a tapped notification, and check guards every minute while the app is open.
// Android's background scheduler covers the rest (about every 15 minutes).
function GuardRuntime() {
  useEffect(() => {
    void setupGuardAlerts().catch(() => undefined)

    const open = (response: Notifications.NotificationResponse | null) => {
      const address = response?.notification.request.content.data?.address
      if (typeof address === 'string') router.push({ params: { address, exit: '1' }, pathname: '/token/[address]' })
    }
    void Notifications.getLastNotificationResponseAsync().then(open)
    const sub = Notifications.addNotificationResponseReceivedListener(open)

    let timer: ReturnType<typeof setInterval> | null = null
    const start = () => {
      if (timer) return
      void runGuardCheck().catch(() => undefined)
      timer = setInterval(() => void runGuardCheck().catch(() => undefined), 60_000)
    }
    const stop = () => {
      if (timer) clearInterval(timer)
      timer = null
    }
    start()
    const appState = AppState.addEventListener('change', (s) => (s === 'active' ? start() : stop()))

    return () => {
      sub.remove()
      appState.remove()
      stop()
    }
  }, [])
  return null
}
