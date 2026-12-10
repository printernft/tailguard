// Runs the Worker locally with plain Node, no Wrangler needed.
//   node proxy/dev.mjs     -> http://localhost:8787  (Android emulator reaches it at http://10.0.2.2:8787)
import http from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { handle } from './worker.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envFile = path.join(root, '.env')
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const env = {
  COINGECKO_API_KEY: process.env.COINGECKO_API_KEY || '',
  DEV_UPSTREAM: process.env.COINGECKO_API_KEY ? '' : process.env.DEV_UPSTREAM || 'https://faint-thicket-5vqq.here.now',
}
const memo = new Map()
const cache = {
  async match(req) {
    const hit = memo.get(req.url)
    if (!hit || hit.until < Date.now()) return undefined
    return new Response(hit.body, { status: 200, headers: hit.headers })
  },
  async put(req, res) {
    const ttl = Number((res.headers.get('cache-control') || '').match(/max-age=(\d+)/)?.[1] || 0)
    memo.set(req.url, { body: await res.text(), headers: Object.fromEntries(res.headers), until: Date.now() + ttl * 1000 })
  },
}

const port = Number(process.env.PORT || 8787)
http
  .createServer(async (req, res) => {
    try {
      const out = await handle(new Request(`http://localhost:${port}${req.url}`, { method: req.method }), env, cache)
      res.writeHead(out.status, Object.fromEntries(out.headers))
      res.end(Buffer.from(await out.arrayBuffer()))
      console.log(out.status, req.url)
    } catch (e) {
      res.writeHead(502, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: String(e?.message || e) }))
    }
  })
  .listen(port, () =>
    console.log(`Tailguard proxy on http://localhost:${port} (${env.COINGECKO_API_KEY ? 'own key' : 'kit dev proxy, no key yet'})`),
  )
