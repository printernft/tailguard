import Ionicons from '@expo/vector-icons/Ionicons'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { extractAddress } from '@/features/guard/api'

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions()
  const [miss, setMiss] = useState<string | null>(null)
  const done = useRef(false)
  const insets = useSafeAreaInsets()

  if (!permission) return <View className="flex-1 bg-black" />

  if (!permission.granted) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-black px-8">
        <Ionicons color="white" name="camera-outline" size={48} />
        <Text className="text-center text-lg text-white">Tailguard needs the camera to read token QR codes.</Text>
        <Button onPress={() => void requestPermission()}>Allow camera</Button>
        <Button onPress={() => router.back()} variant="ghost">
          Cancel
        </Button>
      </View>
    )
  }

  return (
    <View className="flex-1 bg-black">
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        facing="back"
        onBarcodeScanned={({ data }) => {
          if (done.current) return
          const address = extractAddress(data)
          if (!address) {
            setMiss('That QR code has no Solana address in it.')
            return
          }
          done.current = true
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined)
          router.replace({ params: { address }, pathname: '/token/[address]' })
        }}
        style={{ flex: 1 }}
      />
      <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
        <View className="h-64 w-64 rounded-3xl border-4 border-white/80" />
        <Text className="mt-6 text-base font-semibold text-white">Point at a token QR code</Text>
        {miss ? <Text className="mt-2 text-sm text-amber-300">{miss}</Text> : null}
      </View>
      <Pressable
        accessibilityLabel="Close scanner"
        className="absolute left-5 rounded-full bg-black/60 p-3"
        onPress={() => router.back()}
        style={{ top: insets.top + 12 }}
      >
        <Ionicons color="white" name="close" size={24} />
      </Pressable>
    </View>
  )
}
