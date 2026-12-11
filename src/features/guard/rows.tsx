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
