import '../global.css'

import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk'
import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'
import { Stack } from 'expo-router/stack'
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useState } from 'react'
import { Alert, AppState } from 'react-native'
import { Uniwind } from 'uniwind'

import { C } from '@/features/brand/theme'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { extractAddress } from '@/features/guard/api'
import { prepareGuardAlerts, runGuardCheck } from '@/features/guard/monitor'

void SplashScreen.preventAutoHideAsync().catch(() => undefined)
Uniwind.setTheme('dark')

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({ SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold })
  // Never hang on a blank screen: if the fonts fail or stall, open with system fonts.
  const [gaveUp, setGaveUp] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), 2500)
    return () => clearTimeout(t)
  }, [])
  const ready = fontsLoaded || Boolean(fontError) || gaveUp
  useEffect(() => {
    if (fontError) console.warn('Fonts failed to load', fontError)
    if (ready) void SplashScreen.hideAsync().catch(() => undefined)
  }, [ready, fontError])
  if (!ready) return null

  return (
    <ShareIntentProvider>
      <AppProviders>
        <GuardRuntime />
        <ShareRouter />
        <Stack screenOptions={{ contentStyle: { backgroundColor: C.ink }, headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="token/[address]" />
        </Stack>
      </AppProviders>
    </ShareIntentProvider>
  )
}

// "Share to Tailguard" from Telegram, X or a browser: pull the token out of what was shared and open its check.
function ShareRouter() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext()
  useEffect(() => {
    if (!hasShareIntent) return
    const address = extractAddress(shareIntent.text ?? shareIntent.webUrl ?? '')
    resetShareIntent()
    if (address) {
      router.push({ params: { address }, pathname: '/token/[address]' })
    } else {
      Alert.alert('No token found', 'Share a Solana contract address or a pump.fun, Dexscreener, Jupiter or X link.')
    }
  }, [hasShareIntent, shareIntent, resetShareIntent])
  return null
}

// Alerts: open the token from a tapped notification, and check guards every minute while the app is open.
// Android's background scheduler covers the rest (about every 15 minutes).
function GuardRuntime() {
  useEffect(() => {
    void prepareGuardAlerts().catch(() => undefined)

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
