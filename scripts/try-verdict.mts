import { buildVerdict, usd } from '../src/features/guard/verdict.ts'
const B = 'https://faint-thicket-5vqq.here.now/api/cg/onchain/networks/solana'
const j = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json() as any }
const addrs = process.argv.slice(2)
for (const a of addrs) {
  const [info, token, pools] = await Promise.all([j(`${B}/tokens/${a}/info`), j(`${B}/tokens/${a}`), j(`${B}/tokens/${a}/pools`)])
  const v = buildVerdict({ info: info.data.attributes, token: token.data.attributes, pools: pools.data.map((p: any) => p.attributes) })
  console.log(`\n${token.data.attributes.symbol} ${v.level.toUpperCase()} | liq ${usd(v.liquidityUsd)} | exit@2% ${usd(v.exitUsdAt2Pct)} | gt ${v.gtScore?.toFixed(0)} | top10 ${v.top10Pct}% | age ${v.poolAgeHours?.toFixed(1)}h`)
  for (const f of v.findings) console.log(`  [${f.level}] ${f.title}: ${f.detail}`)
}
