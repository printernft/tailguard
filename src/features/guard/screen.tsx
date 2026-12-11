import Ionicons from '@expo/vector-icons/Ionicons'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { type ReactNode, useState } from 'react'
import { Animated, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Ambient } from '@/features/brand/ambient'
import { TailguardMark } from '@/features/brand/mark'
import { C, F } from '@/features/brand/theme'

// A tab screen: the ambient ground, content clear of the status bar and of the floating tab bar.
export function Screen({
  children,
  tabs = true,
  onRefresh,
}: {
  children: ReactNode
  tabs?: boolean
  onRefresh?: () => Promise<unknown>
}) {
  const [refreshing, setRefreshing] = useState(false)
  const insets = useSafeAreaInsets()
  return (
    <View style={{ backgroundColor: C.ink, flex: 1 }}>
      <Ambient />
      <ScrollView
        contentContainerStyle={{
          gap: 22,
          paddingBottom: (tabs ? 110 : 28) + insets.bottom,
          paddingHorizontal: 20,
          paddingTop: insets.top + 12,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              colors={[C.limeInk]}
              onRefresh={() => {
                setRefreshing(true)
                void onRefresh().finally(() => setRefreshing(false))
              }}
              progressBackgroundColor={C.lime}
              progressViewOffset={insets.top}
              refreshing={refreshing}
              tintColor={C.lime}
            />
          ) : undefined
        }
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      <LinearGradient
        colors={[C.ink, 'rgba(6,8,13,0.85)', 'rgba(6,8,13,0)']}
        locations={[0, 0.55, 1]}
        pointerEvents="none"
        style={{ height: insets.top + 10, left: 0, position: 'absolute', right: 0, top: 0 }}
      />
      {tabs ? (
        <LinearGradient
          colors={['rgba(6,8,13,0)', 'rgba(6,8,13,0.9)', C.ink]}
          locations={[0, 0.5, 1]}
          pointerEvents="none"
          style={{ bottom: 0, height: insets.bottom + 110, left: 0, position: 'absolute', right: 0 }}
        />
      ) : null}
    </View>
  )
}

export function BrandHeader({ right }: { right?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, minHeight: 40 }}>
      <TailguardMark size={28} />
      <Text style={{ color: C.text, flex: 1, fontFamily: F.display, fontSize: 20, letterSpacing: -0.5 }}>Tailguard</Text>
      {right}
    </View>
  )
}

// A pushed screen with a fixed top bar that fills in as you scroll, and an optional fixed bottom action.
export function DetailScreen({
  title,
  children,
  footer,
  tone,
}: {
  title: string
  children: ReactNode
  footer?: ReactNode
  tone?: string
}) {
  const insets = useSafeAreaInsets()
  const [scrollY] = useState(() => new Animated.Value(0))
  const barOpacity = scrollY.interpolate({ extrapolate: 'clamp', inputRange: [40, 120], outputRange: [0, 1] })
  return (
    <View style={{ backgroundColor: C.ink, flex: 1 }}>
      <Ambient tone={tone} />
      <Animated.ScrollView
        contentContainerStyle={{ gap: 22, paddingBottom: (footer ? 120 : 30) + insets.bottom, paddingHorizontal: 20, paddingTop: insets.top + 64 }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </Animated.ScrollView>

      <View pointerEvents="box-none" style={{ left: 0, position: 'absolute', right: 0, top: 0 }}>
        <Animated.View
          pointerEvents="none"
          style={{
            backgroundColor: 'rgba(6,8,13,0.94)',
            borderBottomColor: C.hairline,
            borderBottomWidth: 1,
            bottom: 0,
            left: 0,
            opacity: barOpacity,
            position: 'absolute',
            right: 0,
            top: 0,
          }}
        />
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, paddingBottom: 12, paddingHorizontal: 14, paddingTop: insets.top + 8 }}>
          <Pressable
            accessibilityLabel="Back"
            hitSlop={10}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={{
              alignItems: 'center',
              backgroundColor: C.glassHi,
              borderColor: C.hairline,
              borderRadius: 14,
              borderWidth: 1,
              height: 40,
              justifyContent: 'center',
              width: 40,
            }}
          >
            <Ionicons color={C.text} name="chevron-back" size={20} />
          </Pressable>
          <Animated.Text numberOfLines={1} style={{ color: C.text, flex: 1, fontFamily: F.display, fontSize: 17, opacity: barOpacity }}>
            {title}
          </Animated.Text>
        </View>
      </View>

      {footer ? (
        <View
          style={{
            backgroundColor: C.ink,
            borderTopColor: C.hairline,
            borderTopWidth: 1,
            bottom: 0,
            left: 0,
            paddingBottom: insets.bottom + 12,
            paddingHorizontal: 20,
            paddingTop: 12,
            position: 'absolute',
            right: 0,
          }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  )
}
