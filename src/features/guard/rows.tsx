import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

import { C, F } from '@/features/brand/theme'
import { TokenAvatar } from '@/features/guard/ui'

export function TokenRow({
  symbol,
  name,
  imageUrl,
  right,
  onPress,
  onLongPress,
  footer,
}: {
  symbol: string
  name: string
  imageUrl: string | null
  right?: ReactNode
  onPress?: () => void
  onLongPress?: () => void
  footer?: ReactNode
}) {
  return (
    <Pressable
      onLongPress={onLongPress}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? C.glassHi : C.glass,
        borderColor: C.hairline,
        borderRadius: 22,
        borderTopColor: C.hairlineHi,
        borderWidth: 1,
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 13,
      })}
    >
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <TokenAvatar size={38} symbol={symbol} uri={imageUrl} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ color: C.text, fontFamily: F.display, fontSize: 16 }}>
            {symbol}
          </Text>
          <Text numberOfLines={1} style={{ color: C.faint, fontFamily: F.body, fontSize: 12.5 }}>
            {name}
          </Text>
        </View>
        {right}
        
      </View>
      {footer}
    </Pressable>
  )
}

// A placeholder row while data loads.
export function SkeletonRow() {
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: C.glass,
        borderColor: C.hairline,
        borderRadius: 22,
        borderWidth: 1,
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 13,
      }}
    >
      <View style={{ backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 19, height: 38, width: 38 }} />
      <View style={{ flex: 1, gap: 7 }}>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.09)', borderRadius: 6, height: 12, width: '38%' }} />
        <View style={{ backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 6, height: 10, width: '26%' }} />
      </View>
      <View style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 999, height: 22, width: 66 }} />
    </View>
  )
}
