// Tailguard API proxy. The phone app never holds a Coingecko API key: it calls this Worker,
// which checks the path against a short allowlist, adds the key and caches the answer briefly.
//
// Deploy:  npx wrangler deploy        (key: npx wrangler secret put COINGECKO_API_KEY)
// Local:   node proxy/dev.mjs          (reads COINGECKO_API_KEY from .env)

const CG_BASE = 'https://pro-api.coingecko.com/api/v3'
const ADDR = '[1-9A-HJ-NP-Za-km-z]{32,44}'
const ADDRS = `${ADDR}(?:,${ADDR}){0,29}`

// [pattern, cache seconds, allowed query params]
const ROUTES = [
  [new RegExp(`^/onchain/networks/solana/tokens/${ADDR}/info$`), 300, []],
  [new RegExp(`^/onchain/networks/solana/tokens/${ADDR}$`), 30, ['include']],
  [new RegExp(`^/onchain/networks/solana/tokens/${ADDR}/pools$`), 30, ['page', 'sort']],
  [new RegExp(`^/onchain/networks/solana/tokens/${ADDR}/top_holders$`), 300, []],
  [new RegExp(`^/onchain/networks/solana/tokens/multi/${ADDRS}$`), 30, ['include']],
  [
    new RegExp(`^/onchain/simple/networks/solana/token_price/${ADDRS}$`),
    15,
    ['include_market_cap', 'include_24hr_vol', 'include_24hr_price_change', 'include_total_reserve_in_usd'],
  ],
  [new RegExp(`^/onchain/wallets/${ADDR}/balances$`), 30, ['networks']],
  [/^\/onchain\/networks\/solana\/trending_pools$/, 60, ['duration', 'include', 'page']],
]

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
  })

export async function handle(request, env, cache) {
  if (request.method !== 'GET') return json(405, { error: 'GET only' })
  const url = new URL(request.url)
  if (url.pathname === '/health') return json(200, { ok: true, key: Boolean(env.COINGECKO_API_KEY) })
  if (!url.pathname.startsWith('/cg/')) return json(404, { error: 'not found' })

  const path = url.pathname.slice(3)
  const route = ROUTES.find(([re]) => re.test(path))
  if (!route) return json(403, { error: 'path not allowed' })
  const [, ttl, allowed] = route

  const query = new URLSearchParams()
  for (const [k, v] of url.searchParams) if (allowed.includes(k) && /^[A-Za-z0-9_,.-]{1,64}$/.test(v)) query.set(k, v)
  const qs = query.toString()

  let upstream
  let headers = { accept: 'application/json' }
  if (env.COINGECKO_API_KEY) {
    upstream = `${CG_BASE}${path}${qs ? `?${qs}` : ''}`
    headers['x-cg-pro-api-key'] = env.COINGECKO_API_KEY
  } else if (env.DEV_UPSTREAM) {
    // Local development before a key exists: the Long Tail Builder Kit's public proxy.
    upstream = `${env.DEV_UPSTREAM.replace(/\/$/, '')}/api/cg${path}${qs ? `?${qs}` : ''}`
  } else {
    return json(503, { error: 'proxy has no Coingecko API key' })
  }

  const cacheKey = new Request(`https://tailguard-cache${path}?${qs}`)
  if (cache) {
    const hit = await cache.match(cacheKey)
    if (hit) return hit
  }

  const res = await fetch(upstream, { headers })
  const body = await res.text()
  const out = new Response(body, {
    status: res.status,
    headers: {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
      'cache-control': res.ok ? `public, max-age=${ttl}` : 'no-store',
    },
  })
  if (cache && res.ok) await cache.put(cacheKey, out.clone())
  return out
}

export default {
  fetch(request, env) {
    return handle(request, env, typeof caches !== 'undefined' ? caches.default : null)
  },
}
