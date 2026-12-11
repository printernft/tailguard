import Ionicons from '@expo/vector-icons/Ionicons'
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
        backgroundColor: pressed ? C.surfaceHi : C.surface,
        borderColor: C.hairline,
        borderRadius: 18,
        borderTopColor: C.hairlineHi,
        borderWidth: 1,
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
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
        {onPress ? <Ionicons color={C.faint} name="chevron-forward" size={16} /> : null}
      </View>
      {footer}
    </Pressable>
  )
}
