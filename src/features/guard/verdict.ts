// Tailguard's own read of a token. Every number comes from Coingecko API onchain data;
// the levels, wording and exit estimate are Tailguard's, not Coingecko fields.

export type Level = 'danger' | 'caution' | 'clear'

export interface Finding {
  level: Level
  title: string
  detail: string
}

export interface TokenInfoAttrs {
  name?: string
  symbol?: string
  image_url?: string | null
  gt_score?: number | null
  mint_authority?: string | null
  freeze_authority?: string | null
  is_honeypot?: string | null
  developer_holding_percentage?: string | null
  holders?: {
    count?: number | null
    distribution_percentage?: { top_10?: string | null } | null
  } | null
}

export interface TokenAttrs {
  decimals?: number | null
  name?: string
  symbol?: string
  image_url?: string | null
  price_usd?: string | null
  fdv_usd?: string | null
  market_cap_usd?: string | null
  total_reserve_in_usd?: string | null
  volume_usd?: { h24?: string | null } | null
}

export interface PoolAttrs {
  address: string
  name?: string
  pool_created_at?: string | null
  reserve_in_usd?: string | null
  price_change_percentage?: Record<string, string | null> | null
  transactions?: Record<string, { buys?: number; sells?: number; buyers?: number; sellers?: number }> | null
  volume_usd?: Record<string, string | null> | null
}

export interface VerdictInput {
  info?: TokenInfoAttrs | null
  token?: TokenAttrs | null
  pools?: PoolAttrs[]
  now?: number
}

export interface Verdict {
  level: Level
  headline: string
  findings: Finding[]
  liquidityUsd: number | null
  exitUsdAt2Pct: number | null
  priceChange: { h1: number | null; h24: number | null }
  gtScore: number | null
  top10Pct: number | null
  holderCount: number | null
  poolAgeHours: number | null
}

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

export function usd(n: number | null, digits = 0): string {
  if (n === null) return 'n/a'
  const abs = Math.abs(n)
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(1)}B`
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(1)}M`
  if (abs >= 1e4) return `$${Math.round(n / 1e3)}K`
  return `$${n.toLocaleString('en-US', { maximumFractionDigits: digits })}`
}

export function priceUsd(n: number | null): string {
  if (n === null) return 'n/a'
  if (n >= 1) return `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
  if (n === 0) return '$0'
  const digits = Math.min(12, Math.max(2, -Math.floor(Math.log10(n)) + 2))
  return `$${n.toFixed(digits)}`
}

// Selling into a constant-product pool: a sale worth v against a quote side worth Q moves the
// price by about v / (Q + v). For a 2% move, v = 0.02 * Q / 0.98. Concentrated pools differ,
// so the app also checks a live Jupiter quote before an exit.
export function exitUsdAtImpact(liquidityUsd: number | null, impact = 0.02): number | null {
  if (liquidityUsd === null || liquidityUsd <= 0) return null
  const quoteSide = liquidityUsd / 2
  return (impact * quoteSide) / (1 - impact)
}

export function buildVerdict({ info, token, pools = [], now = Date.now() }: VerdictInput): Verdict {
  const findings: Finding[] = []
  const add = (level: Level, title: string, detail: string) => findings.push({ level, title, detail })

  const sortedPools = [...pools].sort((a, b) => (num(b.reserve_in_usd) ?? 0) - (num(a.reserve_in_usd) ?? 0))
  const top = sortedPools[0]
  const liquidityUsd =
    num(token?.total_reserve_in_usd) ??
    (sortedPools.length ? sortedPools.reduce((s, p) => s + (num(p.reserve_in_usd) ?? 0), 0) : null)
  const marketCap = num(token?.market_cap_usd) ?? num(token?.fdv_usd)
  const gtScore = num(info?.gt_score)
  const top10Pct = num(info?.holders?.distribution_percentage?.top_10)
  const holderCount = num(info?.holders?.count)
  const devPct = num(info?.developer_holding_percentage)
  const oldest = sortedPools
    .map((p) => (p.pool_created_at ? Date.parse(p.pool_created_at) : NaN))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b)[0]
  const poolAgeHours = oldest ? (now - oldest) / 3_600_000 : null
  const h1 = num(top?.price_change_percentage?.h1)
  const h24 = num(top?.price_change_percentage?.h24)

  // Contract controls
  if (info?.mint_authority === 'yes') {
    add('danger', 'Creator can print more', 'Mint authority is still on. New supply can be created at any time and dilute you.')
  }
  if (info?.freeze_authority === 'yes') {
    add('danger', 'Creator can freeze your tokens', 'Freeze authority is still on. Your balance can be locked so you cannot sell.')
  }
  if (info?.is_honeypot === 'yes') {
    add('danger', 'Flagged as a honeypot', 'Coingecko flags this token as one you may not be able to sell.')
  }

  // Liquidity
  if (liquidityUsd === null) {
    add('caution', 'No pool data', 'No liquidity pools were found for this token.')
  } else if (liquidityUsd < 10_000) {
    add('danger', 'Almost no liquidity', `${usd(liquidityUsd)} in pools. A small sell moves the price hard.`)
  } else if (liquidityUsd < 50_000) {
    add('caution', 'Thin liquidity', `${usd(liquidityUsd)} in pools. Size your entry small.`)
  }
  if (liquidityUsd !== null && marketCap !== null && marketCap > 0) {
    const ratio = liquidityUsd / marketCap
    if (ratio < 0.005 && marketCap > 100_000) {
      add('caution', 'Market cap far above liquidity', `Pools hold ${(ratio * 100).toFixed(2)}% of the ${usd(marketCap)} market cap. Most holders could not all get out.`)
    }
  }

  // Holders
  if (top10Pct !== null) {
    // Deep markets park supply in pools, treasuries and exchanges, so concentration only reads as Danger on thin ones.
    const deep = liquidityUsd !== null && liquidityUsd >= 1_000_000
    if (top10Pct > 70 && !deep) add('danger', 'A few wallets own most of it', `Top 10 wallets hold ${top10Pct.toFixed(1)}% (pool accounts can be in this list).`)
    else if (top10Pct > 45) add('caution', 'Concentrated holders', `Top 10 wallets hold ${top10Pct.toFixed(1)}%. Pools, treasuries and exchanges can be in this list.`)
  }
  if (devPct !== null) {
    if (devPct > 20) add('danger', 'Developer holds a big bag', `The developer wallet holds ${devPct.toFixed(1)}% of supply.`)
    else if (devPct > 5) add('caution', 'Developer still holds supply', `The developer wallet holds ${devPct.toFixed(1)}% of supply.`)
  }
  if (holderCount !== null && holderCount < 200) {
    add('caution', 'Very few holders', `${holderCount.toLocaleString('en-US')} holders so far.`)
  }

  // Age and flow
  if (poolAgeHours !== null && poolAgeHours < 24) {
    const mins = Math.max(1, Math.round(poolAgeHours * 60))
    const hrs = Math.round(poolAgeHours)
    add('caution', 'Brand new', `The oldest pool is ${poolAgeHours < 1 ? `${mins} minute${mins === 1 ? '' : 's'}` : `${hrs} hour${hrs === 1 ? '' : 's'}`} old.`)
  }
  if (h1 !== null && h1 <= -30) {
    add('danger', 'Dumping right now', `Down ${Math.abs(h1).toFixed(0)}% in the last hour.`)
  } else if (h1 !== null && h1 <= -15) {
    add('caution', 'Falling fast', `Down ${Math.abs(h1).toFixed(0)}% in the last hour.`)
  }
  const tx = top?.transactions?.h1
  if (tx && (tx.sellers ?? 0) >= 10 && (tx.sellers ?? 0) > 2.5 * Math.max(1, tx.buyers ?? 0)) {
    add('caution', 'Sellers outnumber buyers', `${tx.sellers} sellers vs ${tx.buyers ?? 0} buyers in the last hour.`)
  }
  if (gtScore !== null && gtScore < 30) {
    add('caution', 'Low GT Score', `Coingecko's GT Score is ${gtScore.toFixed(0)} out of 100.`)
  }

  const level: Level = findings.some((f) => f.level === 'danger')
    ? 'danger'
    : findings.some((f) => f.level === 'caution')
      ? 'caution'
      : 'clear'

  if (level === 'clear') {
    add('clear', 'No red flags found', 'Mint and freeze are off, liquidity is healthy and holders are spread out. Still your call.')
  }

  const headline =
    level === 'danger' ? 'Walk away or size tiny' : level === 'caution' ? 'Buy small, watch closely' : 'No red flags found'

  const order: Record<Level, number> = { danger: 0, caution: 1, clear: 2 }
  findings.sort((a, b) => order[a.level] - order[b.level])

  return {
    level,
    headline,
    findings,
    liquidityUsd,
    exitUsdAt2Pct: exitUsdAtImpact(liquidityUsd),
    priceChange: { h1, h24 },
    gtScore,
    top10Pct,
    holderCount,
    poolAgeHours,
  }
}
