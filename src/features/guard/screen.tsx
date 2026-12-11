import type { ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { TailguardMark } from '@/features/brand/mark'
import { C, F } from '@/features/brand/theme'

export function Screen({ children, top = true }: { children: ReactNode; top?: boolean }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      contentContainerStyle={{ gap: 22, paddingBottom: 28, paddingHorizontal: 20, paddingTop: top ? insets.top + 10 : 14 }}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: C.ink, flex: 1 }}
    >
      {children}
    </ScrollView>
  )
}

export function BrandHeader({ right }: { right?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}>
      <TailguardMark size={30} />
      <Text style={{ color: C.text, flex: 1, fontFamily: F.display, fontSize: 21, letterSpacing: -0.4 }}>Tailguard</Text>
      {right}
    </View>
  )
}
