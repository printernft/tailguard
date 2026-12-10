// Exits route through Jupiter's public swap API. Quotes are free; the swap transaction is
// built for the connected wallet and signed through Mobile Wallet Adapter.

const JUP = 'https://lite-api.jup.ag/swap/v1'
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

export interface ExitQuote {
  inAmountRaw: string
  outUsdc: number
  priceImpactPct: number
  route: string
  raw: unknown
}

export async function quoteExit(mint: string, amountRaw: string, slippageBps = 300): Promise<ExitQuote> {
  const url = `${JUP}/quote?inputMint=${mint}&outputMint=${USDC_MINT}&amount=${amountRaw}&slippageBps=${slippageBps}`
  const res = await fetch(url)
  const body = (await res.json()) as {
    error?: string
    outAmount?: string
    inAmount?: string
    priceImpactPct?: string
    routePlan?: { swapInfo?: { label?: string } }[]
  }
  if (!res.ok || body.error) throw new Error(body.error || `Jupiter quote failed (${res.status})`)
  return {
    inAmountRaw: body.inAmount ?? amountRaw,
    outUsdc: Number(body.outAmount ?? 0) / 1e6,
    priceImpactPct: Number(body.priceImpactPct ?? 0) * 100,
    route: (body.routePlan ?? [])
      .map((r) => r.swapInfo?.label)
      .filter(Boolean)
      .join(' > '),
    raw: body,
  }
}

export async function buildExitTransaction(quote: ExitQuote, userPublicKey: string): Promise<Uint8Array> {
  const res = await fetch(`${JUP}/swap`, {
    body: JSON.stringify({
      dynamicComputeUnitLimit: true,
      prioritizationFeeLamports: 'auto',
      quoteResponse: quote.raw,
      userPublicKey,
      wrapAndUnwrapSol: true,
    }),
    headers: { 'content-type': 'application/json' },
    method: 'POST',
  })
  const body = (await res.json()) as { swapTransaction?: string; error?: string }
  if (!res.ok || !body.swapTransaction) throw new Error(body.error || `Jupiter swap failed (${res.status})`)
  return base64ToBytes(body.swapTransaction)
}

// Raw amount for a USD size, from price and decimals.
export function rawAmountForUsd(usdSize: number, priceUsd: number, decimals: number): string | null {
  if (!(priceUsd > 0) || !(usdSize > 0)) return null
  const tokens = usdSize / priceUsd
  const raw = BigInt(Math.floor(tokens * 10 ** Math.min(decimals, 9))) * 10n ** BigInt(Math.max(0, decimals - 9))
  return raw > 0n ? raw.toString() : null
}

function base64ToBytes(b64: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '')
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4))
  let buffer = 0
  let bits = 0
  let i = 0
  for (const c of clean) {
    buffer = (buffer << 6) | alphabet.indexOf(c)
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out[i++] = (buffer >> bits) & 0xff
    }
  }
  return out.slice(0, i)
}
