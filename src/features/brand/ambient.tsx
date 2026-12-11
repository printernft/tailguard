import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'

import { C } from '@/features/brand/theme'

const grain = require('../../../assets/images/grain.png')

// The Tailguard ground: deep ink, two soft light fields (lime high left, indigo low right) and fine grain.
export function Ambient({ tone = C.lime }: { tone?: string }) {
  const { height, width } = useWindowDimensions()
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg height={height} width={width}>
        <Defs>
          <RadialGradient cx="12%" cy="4%" id="a" r="70%">
            <Stop offset="0" stopColor={tone} stopOpacity="0.16" />
            <Stop offset="0.55" stopColor={tone} stopOpacity="0.03" />
            <Stop offset="1" stopColor={tone} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient cx="100%" cy="78%" id="b" r="75%">
            <Stop offset="0" stopColor="#5B5CFF" stopOpacity="0.16" />
            <Stop offset="1" stopColor="#5B5CFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect fill={C.ink} height={height} width={width} />
        <Rect fill="url(#a)" height={height} width={width} />
        <Rect fill="url(#b)" height={height} width={width} />
      </Svg>
      <Image resizeMode="repeat" source={grain} style={[StyleSheet.absoluteFill, { opacity: 0.32 }]} />
    </View>
  )
}
