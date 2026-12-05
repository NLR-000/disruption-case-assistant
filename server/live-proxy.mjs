/**
 * OPTIONAL "Live AI" proxy for the Disruption Case Assistant demo.
 *
 * Serves the built demo (dist/index.html) and one endpoint, POST /api/intake,
 * that asks Claude to turn the passenger's plain-English message into
 * constraints { arriveBy, airports, maxStops }. Credentials stay here on the
 * server (from .env or `ant auth login`) and are never sent to the browser.
 *
 * The AI only interprets the passenger's words. Eligibility labels are still
 * decided by the rules code in src/logic/rules.ts.
 *
 * Run:  npm run live   → http://localhost:8787
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT ?? 8787)
const MODEL = 'claude-opus-5-5'
const TIMEOUT_MS = 2800 // the browser gives up at 3 s and uses the scripted parser

// --- tiny .env loader (no dependency) ---------------------------------------
const envFile = path.join(root, '.env')
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

// Reads ANTHROPIC_API_KEY, or an `ant auth login` profile.
const client = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 0 })

const Constraints = z.object({
  arriveBy: z.string().nullable().describe('Latest arrival time today as 24-hour "HH:MM", or null if not stated'),
  airports: z
    .array(z.enum(['DCA', 'IAD', 'BWI']))
    .nullable()
    .describe('Washington-area departure airports the passenger accepts, or null if not stated'),
  maxStops: z.number().nullable().describe('Maximum number of stops accepted (0 = nonstop), or null if not stated'),
})

const SYSTEM = `You read a single message from an airline passenger whose flight from Washington Reagan National (DCA) to Cleveland (CLE) today was canceled for weather. Extract only what they said about:
- arriveBy: the latest time they must arrive in Cleveland today, as 24-hour HH:MM. "by 5" or "5 p.m." means 17:00.
- airports: which Washington-area airports they can leave from. Reagan/National = DCA, Dulles = IAD, Baltimore/BWI = BWI. Include DCA if they mention it.
- maxStops: the most stops they accept (nonstop/direct = 0, "one stop is fine" = 1).
Use null for anything they did not say. Do not guess, and do not decide which flights are eligible.`

async function interpret(message) {
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 1024,
    output_config: { effort: 'low', format: zodOutputFormat(Constraints) },
    system: SYSTEM,
    messages: [{ role: 'user', content: message }],
  })
  if (response.stop_reason === 'refusal' || !response.parsed_output) throw new Error('no usable answer')
  return response.parsed_output
}

/** Convert and sanity-check the model's answer; anything off becomes null (scripted fallback for that field). */
function toConstraints(raw) {
  const t = raw.arriveBy?.match(/^(\d{1,2}):(\d{2})$/)
  const arriveBy = t && Number(t[1]) < 24 && Number(t[2]) < 60 ? Number(t[1]) * 60 + Number(t[2]) : null
  const airports = Array.isArray(raw.airports) && raw.airports.length ? [...new Set(raw.airports)] : null
  const maxStops = Number.isInteger(raw.maxStops) && raw.maxStops >= 0 && raw.maxStops <= 2 ? raw.maxStops : null
  return { arriveBy, airports, maxStops }
}

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' })
  res.end(type === 'application/json' ? JSON.stringify(body) : body)
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/intake') {
    let body = ''
    for await (const chunk of req) {
      body += chunk
      if (body.length > 4000) return send(res, 413, { error: 'message too long' })
    }
    try {
      const { message } = JSON.parse(body || '{}')
      if (typeof message !== 'string' || !message.trim()) return send(res, 400, { error: 'message required' })
      const started = Date.now()
      const constraints = toConstraints(await interpret(message.slice(0, 1000)))
      console.log(`[live-ai] ${Date.now() - started} ms →`, constraints)
      return send(res, 200, { constraints, model: MODEL })
    } catch (err) {
      // The browser falls back to the scripted parser on any non-200.
      console.warn('[live-ai] falling back:', err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err.message)
      return send(res, 502, { error: 'live AI unavailable' })
    }
  }

  if (req.method === 'GET' && (req.url === '/' || req.url?.startsWith('/?'))) {
    const page = path.join(root, 'dist', 'index.html')
    if (!fs.existsSync(page)) return send(res, 500, 'Run `npm run build` first.', 'text/plain')
    return send(res, 200, fs.readFileSync(page), 'text/html; charset=utf-8')
  }

  send(res, 404, 'Not found', 'text/plain')
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Disruption Case Assistant (Live AI available) → http://localhost:${PORT}`)
  console.log('Toggle "Live AI" in the presenter bar. Scripted demo mode stays the default.')
})
