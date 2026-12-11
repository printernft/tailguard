import Ionicons from '@expo/vector-icons/Ionicons'
import type { BottomTabBarProps } from 'expo-router/js-tabs'
import { LinearGradient } from 'expo-linear-gradient'
import * as Haptics from 'expo-haptics'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { C, F } from '@/features/brand/theme'

const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
  guard: ['shield-outline', 'shield'],
  index: ['scan-outline', 'scan'],
  settings: ['options-outline', 'options'],
}

// A floating glass bar that sits above Android's gesture area instead of under it.
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  return (
    <View pointerEvents="box-none" style={{ bottom: Math.max(insets.bottom, 10) + 6, left: 18, position: 'absolute', right: 18 }}>
      <View
        style={{
          backgroundColor: 'rgba(13,17,25,0.985)',
          borderColor: C.hairline,
          borderRadius: 26,
          borderTopColor: C.hairlineHi,
          borderWidth: 1,
          elevation: 18,
          flexDirection: 'row',
          overflow: 'hidden',
          padding: 6,
          shadowColor: '#000',
          shadowOffset: { height: 12, width: 0 },
          shadowOpacity: 0.5,
          shadowRadius: 24,
        }}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.06)', 'rgba(255,255,255,0)']}
          pointerEvents="none"
          style={{ bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }}
        />
        {state.routes.map((route, i) => {
          const focused = state.index === i
          const label = (descriptors[route.key].options.title as string) ?? route.name
          const [off, on] = ICONS[route.name] ?? ['ellipse-outline', 'ellipse']
          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              key={route.key}
              onPress={() => {
                const e = emitter.emit({ canPreventDefault: true, target: route.key, type: 'tabPress' })
                if (!focused && !e.defaultPrevented) {
                  void Haptics.selectionAsync().catch(() => undefined)
                  navigateToTab(route.key)
                }
              }}
              style={{
                alignItems: 'center',
                backgroundColor: focused ? C.limeSoft : 'transparent',
                borderRadius: 20,
                flex: 1,
                flexDirection: 'row',
                gap: 8,
                justifyContent: 'center',
                paddingVertical: 12,
              }}
            >
              <Ionicons color={focused ? C.lime : C.faint} name={focused ? on : off} size={19} />
              {focused ? <Text style={{ color: C.lime, fontFamily: F.display, fontSize: 13.5 }}>{label}</Text> : null}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
