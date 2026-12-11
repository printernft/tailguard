// Tailguard brand. Dark only: ink base, one signature accent (tail lime). Red, amber and green are
// reserved for the verdict levels and never used as decoration.
export const C = {
  ink: '#06080D',
  ink2: '#0B0F17',
  surface: '#111622',
  surfaceHi: '#171D2B',
  glass: 'rgba(255,255,255,0.045)',
  glassHi: 'rgba(255,255,255,0.075)',
  hairline: 'rgba(255,255,255,0.08)',
  hairlineHi: 'rgba(255,255,255,0.16)',
  text: '#F1F4F9',
  muted: '#9AA3B5',
  faint: '#5E6779',
  lime: '#D4FF3F',
  limeInk: '#0A0E15',
  limeSoft: 'rgba(212,255,63,0.12)',
  indigo: '#5B5CFF',
  danger: '#FF4D5E',
  caution: '#FFB020',
  clear: '#2BD67B',
  coingecko: '#8DC63F',
}

export const F = {
  display: 'SpaceGrotesk_700Bold',
  displayMed: 'SpaceGrotesk_500Medium',
  body: 'SpaceGrotesk_400Regular',
}

// Stable colour for a token without a logo, from its symbol.
export function tokenHue(symbol: string) {
  let h = 0
  for (const ch of symbol) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}
