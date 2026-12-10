const SOLANA_ADDRESS = /[1-9A-HJ-NP-Za-km-z]{32,44}/
const BASE_MINTS = new Set([
  'So11111111111111111111111111111111111111112',
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
])

export function isSolanaAddress(text: string) {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(text.trim())
}

// Pull a token mint out of whatever people paste or scan: a bare address, a solana: URI,
// or a link from a chart site, launchpad, explorer or swap page.
export function extractAddress(text: string | null | undefined): string | null {
  if (!text) return null
  const cleaned = text.trim()
  if (isSolanaAddress(cleaned)) return cleaned
  const withoutScheme = cleaned.replace(/^solana:/i, '')
  if (isSolanaAddress(withoutScheme.split('?')[0])) return withoutScheme.split('?')[0]
  try {
    const url = new URL(cleaned)
    // Swap links name two tokens: the interesting one is the one that is not SOL or a stablecoin.
    const found = ['outputMint', 'buy', 'token', 'address', 'mint', 'inputMint', 'sell']
      .map((key) => url.searchParams.get(key))
      .filter((v): v is string => Boolean(v && isSolanaAddress(v)))
    const pick = found.find((v) => !BASE_MINTS.has(v)) ?? found[0]
    if (pick) return pick
    const parts = url.pathname.split('/').filter(Boolean).reverse()
    for (const part of parts) {
      const candidate = part.split('-').find((p) => isSolanaAddress(p))
      if (candidate) return candidate
      if (isSolanaAddress(part)) return part
    }
  } catch {
    // not a URL
  }
  const match = cleaned.match(SOLANA_ADDRESS)
  return match ? match[0] : null
}
