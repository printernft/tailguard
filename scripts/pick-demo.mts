import { buildVerdict, usd } from '../src/features/guard/verdict.ts'
const P = 'https://tailguard-proxy.raf-88b.workers.dev/cg/onchain/networks/solana'
const j = async (u: string) => (await fetch(u)).json() as any
const tr = await j(`${P}/trending_pools?include=base_token&duration=1h`)
const ids = [...new Set(tr.data.map((p: any) => p.relationships.base_token.data.id.replace('solana_', '')))].slice(0, 14) as string[]
for (const a of ids) {
  try {
    const [info, token, pools] = await Promise.all([j(`${P}/tokens/${a}/info`), j(`${P}/tokens/${a}`), j(`${P}/tokens/${a}/pools`)])
    const v = buildVerdict({ info: info.data?.attributes, token: token.data.attributes, pools: pools.data.map((p: any) => p.attributes) })
    console.log(`${v.level.padEnd(7)} ${token.data.attributes.symbol.padEnd(10)} liq ${usd(v.liquidityUsd).padEnd(7)} h1 ${v.priceChange.h1}% | ${v.findings.map((f) => f.title).join('; ')} | ${a}`)
  } catch (e) { console.log('skip', a) }
}
