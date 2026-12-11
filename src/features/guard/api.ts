import {
  buildVerdict,
  type PoolAttrs,
  type TokenAttrs,
  type TokenInfoAttrs,
  type Verdict,
} from '@/features/guard/verdict'

export { extractAddress, isSolanaAddress } from '@/features/guard/address'

// The app only talks to the Tailguard proxy. The Coingecko API key lives on the proxy, never in the APK.
export const PROXY_URL = (process.env.EXPO_PUBLIC_PROXY_URL || 'http://10.0.2.2:8787').replace(/\/$/, '')

async function cg<T>(path: string): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${PROXY_URL}/cg${path}`)
  } catch {
    throw new Error('Could not reach the Tailguard server. Check your connection.')
  }
  if (res.status === 404 || res.status === 400) throw new Error('Coingecko API has no onchain data for this address.')
  if (res.status === 429) throw new Error('Rate limited. Try again in a minute.')
  if (!res.ok) throw new Error(`Coingecko API error ${res.status}`)
  return (await res.json()) as T
}

interface JsonApi<A> {
  data: { id: string; attributes: A; relationships?: Record<string, { data?: { id: string } | { id: string }[] }> }
  included?: { id: string; type: string; attributes: Record<string, unknown> }[]
}
interface JsonApiList<A> {
  data: { id: string; attributes: A; relationships?: Record<string, { data?: { id: string } }> }[]
  included?: { id: string; type: string; attributes: Record<string, unknown> }[]
}

export interface TokenReport {
  address: string
  name: string
  symbol: string
  imageUrl: string | null
  decimals: number
  priceUsd: number | null
  marketCapUsd: number | null
  volume24hUsd: number | null
  pools: PoolAttrs[]
  verdict: Verdict
  fetchedAt: number
}

export async function getTokenReport(address: string): Promise<TokenReport> {
  const [info, token, pools] = await Promise.all([
    cg<JsonApi<TokenInfoAttrs>>(`/onchain/networks/solana/tokens/${address}/info`).catch(() => null),
    cg<JsonApi<TokenAttrs>>(`/onchain/networks/solana/tokens/${address}`),
    cg<JsonApiList<PoolAttrs>>(`/onchain/networks/solana/tokens/${address}/pools`).catch(() => null),
  ])
  const t = token.data.attributes
  const i = info?.data.attributes
  const poolList = pools?.data.map((p) => p.attributes) ?? []
  const n = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))
  return {
    address,
    name: t.name || i?.name || 'Unknown token',
    symbol: t.symbol || i?.symbol || '?',
    imageUrl: goodImage(i?.image_url) ?? goodImage(t.image_url),
    decimals: t.decimals ?? 0,
    priceUsd: n(t.price_usd),
    marketCapUsd: n(t.market_cap_usd) ?? n(t.fdv_usd),
    volume24hUsd: n(t.volume_usd?.h24),
    pools: poolList,
    verdict: buildVerdict({ info: i, token: t, pools: poolList }),
    fetchedAt: Date.now(),
  }
}

export interface PriceTick {
  priceUsd: number | null
  liquidityUsd: number | null
  change24h: number | null
}

export async function getPrices(addresses: string[]): Promise<Record<string, PriceTick>> {
  const out: Record<string, PriceTick> = {}
  for (let i = 0; i < addresses.length; i += 30) {
    const chunk = addresses.slice(i, i + 30)
    const res = await cg<{
      data: {
        attributes: {
          token_prices?: Record<string, string | null>
          total_reserve_in_usd?: Record<string, string | null>
          h24_price_change_percentage?: Record<string, string | null>
        }
      }
    }>(
      `/onchain/simple/networks/solana/token_price/${chunk.join(',')}?include_total_reserve_in_usd=true&include_24hr_price_change=true`,
    )
    const a = res.data.attributes
    for (const addr of chunk) {
      const n = (v: string | null | undefined) => (v === null || v === undefined || v === '' ? null : Number(v))
      out[addr] = {
        priceUsd: n(a.token_prices?.[addr]),
        liquidityUsd: n(a.total_reserve_in_usd?.[addr]),
        change24h: n(a.h24_price_change_percentage?.[addr]),
      }
    }
  }
  return out
}

export interface Holding {
  address: string
  imageUrl: string | null
  name: string
  symbol: string
  decimals: number
  balance: number
  balanceRaw: string
  priceUsd: number | null
  valueUsd: number | null
  change24h: number | null
  liquidityUsd: number | null
  native: boolean
}

export async function getWalletHoldings(owner: string): Promise<{ totalUsd: number | null; holdings: Holding[] }> {
  const res = await cg<{
    data: {
      attributes: {
        total_value_usd?: string | null
        balances: {
          address: string
          token_type: string
          name: string
          symbol: string
          decimals: number
          balance_raw: string
          balance: string
          price_usd: string | null
          value_usd: string | null
          h24_price_change_percentage: string | null
          total_reserve_in_usd: string | null
        }[]
      }
    }
  }>(`/onchain/wallets/${owner}/balances?networks=solana`)
  const n = (v: string | null | undefined) => (v === null || v === undefined || v === '' ? null : Number(v))
  const logos = await getLogos(res.data.attributes.balances.map((b) => (b.token_type === 'native' ? WSOL : b.address)))
  return {
    totalUsd: n(res.data.attributes.total_value_usd),
    holdings: res.data.attributes.balances.map((b) => ({
      address: b.address,
      imageUrl: logos[b.token_type === 'native' ? WSOL : b.address] ?? null,
      name: b.name,
      symbol: b.symbol,
      decimals: b.decimals,
      balance: Number(b.balance),
      balanceRaw: b.balance_raw,
      priceUsd: n(b.price_usd),
      valueUsd: n(b.value_usd),
      change24h: n(b.h24_price_change_percentage),
      liquidityUsd: n(b.total_reserve_in_usd),
      native: b.token_type === 'native',
    })),
  }
}

const WSOL = 'So11111111111111111111111111111111111111112'

export function goodImage(u: string | null | undefined): string | null {
  return u && !/missing/i.test(u) ? u : null
}

// Logos for many tokens in one Coingecko call (wallet balances carry no images).
export async function getLogos(addresses: string[]): Promise<Record<string, string>> {
  const uniq = [...new Set(addresses)].slice(0, 30)
  if (!uniq.length) return {}
  try {
    const res = await cg<{ data: { attributes: { address: string; image_url?: string | null } }[] }>(
      `/onchain/networks/solana/tokens/multi/${uniq.join(',')}`,
    )
    const out: Record<string, string> = {}
    for (const d of res.data) {
      const u = goodImage(d.attributes.image_url)
      if (u) out[d.attributes.address] = u
    }
    return out
  } catch {
    return {}
  }
}

export interface TrendingToken {
  address: string
  name: string
  symbol: string
  imageUrl: string | null
  priceUsd: number | null
  change1h: number | null
  change24h: number | null
  liquidityUsd: number | null
  poolCreatedAt: string | null
}

export async function getTrending(): Promise<TrendingToken[]> {
  const res = await cg<JsonApiList<PoolAttrs & { base_token_price_usd?: string }>>(
    '/onchain/networks/solana/trending_pools?include=base_token&duration=1h',
  )
  const tokens = new Map((res.included ?? []).filter((x) => x.type === 'token').map((x) => [x.id, x.attributes]))
  const seen = new Set<string>()
  const out: TrendingToken[] = []
  for (const p of res.data) {
    const id = p.relationships?.base_token?.data?.id
    const t = id ? tokens.get(id) : undefined
    const address = (t?.address as string) || id?.replace(/^solana_/, '')
    if (!address || seen.has(address)) continue
    seen.add(address)
    const n = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))
    out.push({
      address,
      name: (t?.name as string) || p.attributes.name || 'Unknown',
      symbol: (t?.symbol as string) || '?',
      imageUrl: goodImage(t?.image_url as string | null),
      priceUsd: n(p.attributes.base_token_price_usd),
      change1h: n(p.attributes.price_change_percentage?.h1),
      change24h: n(p.attributes.price_change_percentage?.h24),
      liquidityUsd: n(p.attributes.reserve_in_usd),
      poolCreatedAt: p.attributes.pool_created_at ?? null,
    })
  }
  return out
}
