// Offline tests for Tailguard's token read and link parsing.  Run: npm test
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { extractAddress } from '../src/features/guard/address.ts'
import { buildVerdict, exitUsdAtImpact } from '../src/features/guard/verdict.ts'

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'))
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
const NOW = Date.parse('2026-12-10T20:10:00Z')

test('an established token with mint and freeze off is not danger', () => {
  const v = buildVerdict({
    info: fixture('info.json').data.attributes,
    now: NOW,
    pools: fixture('pools.json').data.map((p: { attributes: unknown }) => p.attributes),
    token: fixture('token.json').data.attributes,
  })
  assert.notEqual(v.level, 'danger')
  assert.ok(v.liquidityUsd && v.liquidityUsd > 1_000_000)
  assert.ok(!v.findings.some((f) => f.title.includes('print more')))
})

test('mint authority, freeze authority and thin liquidity are danger', () => {
  const v = buildVerdict({
    info: { freeze_authority: 'yes', gt_score: 12, mint_authority: 'yes' },
    now: NOW,
    pools: [{ address: 'p', pool_created_at: '2026-12-10T19:50:00Z', price_change_percentage: { h1: '-60' }, reserve_in_usd: '3000' }],
    token: { market_cap_usd: '90000', total_reserve_in_usd: '3000' },
  })
  assert.equal(v.level, 'danger')
  const titles = v.findings.map((f) => f.title)
  for (const t of ['Creator can print more', 'Creator can freeze your tokens', 'Almost no liquidity', 'Dumping right now', 'Brand new']) {
    assert.ok(titles.includes(t), `missing: ${t}`)
  }
  assert.equal(v.findings[0].level, 'danger')
})

test('a clean token says so without promising safety', () => {
  const v = buildVerdict({
    info: { freeze_authority: 'no', gt_score: 80, holders: { count: 5000, distribution_percentage: { top_10: '20' } }, mint_authority: 'no' },
    now: NOW,
    pools: [{ address: 'p', pool_created_at: '2025-01-01T00:00:00Z', price_change_percentage: { h1: '2' }, reserve_in_usd: '900000' }],
    token: { market_cap_usd: '20000000', total_reserve_in_usd: '900000' },
  })
  assert.equal(v.level, 'clear')
  assert.equal(v.headline, 'No red flags found')
})

test('holder concentration is not Danger on a deep market', () => {
  const v = buildVerdict({
    info: { freeze_authority: 'no', gt_score: 70, holders: { count: 90000, distribution_percentage: { top_10: '82' } }, mint_authority: 'no' },
    now: NOW,
    pools: [{ address: 'p', pool_created_at: '2023-01-01T00:00:00Z', price_change_percentage: { h1: '0.2' }, reserve_in_usd: '6000000' }],
    token: { market_cap_usd: '500000000', total_reserve_in_usd: '6000000' },
  })
  assert.equal(v.level, 'caution')
  assert.ok(v.findings.some((f) => f.title === 'Concentrated holders'))
})

test('exit estimate follows the constant-product rule', () => {
  // $1M of liquidity: $500k quote side, 2% impact allows about $10.2k.
  const v = exitUsdAtImpact(1_000_000)
  assert.ok(v && Math.abs(v - 10_204) < 5)
  assert.equal(exitUsdAtImpact(null), null)
})

test('pulls a mint out of what people paste and scan', () => {
  assert.equal(extractAddress(BONK), BONK)
  assert.equal(extractAddress(`solana:${BONK}?amount=1`), BONK)
  assert.equal(extractAddress(`https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=${BONK}`), BONK)
  assert.equal(extractAddress(`https://jup.ag/swap?sell=${BONK}&buy=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`), BONK)
  assert.equal(extractAddress(`https://pump.fun/coin/${BONK}`), BONK)
  assert.equal(extractAddress(`https://dexscreener.com/solana/${BONK}`), BONK)
  assert.equal(extractAddress(`ape this ${BONK} now`), BONK)
  assert.equal(extractAddress('hello'), null)
  assert.equal(extractAddress(''), null)
})
