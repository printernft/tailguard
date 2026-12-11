import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg'

import { C } from '@/features/brand/theme'
import { SHIELD_PATH, TAIL_BARS } from '@/features/brand/mark-path'

// The Tailguard mark: a shield with the long tail cut out of it.
export function TailguardMark({ size = 28, color = C.lime }: { size?: number; color?: string }) {
  const id = `tg-${Math.round(size)}`
  return (
    <Svg height={size} viewBox="0 0 100 100" width={size}>
      <Defs>
        <Mask height="100" id={id} maskUnits="userSpaceOnUse" width="100" x="0" y="0">
          <Rect fill="white" height="100" width="100" />
          {TAIL_BARS.map((b, i) => (
            <Rect fill="black" height={b.h} key={i} rx={b.rx} width={b.w} x={b.x} y={b.y} />
          ))}
        </Mask>
      </Defs>
      <G mask={`url(#${id})`}>
        <Path d={SHIELD_PATH} fill={color} />
      </G>
    </Svg>
  )
}
