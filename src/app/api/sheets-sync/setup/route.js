// One-time setup: creates every tab and writes its header row in all 5 spreadsheets.
// Call with:  POST /api/sheets-sync/setup   header  x-webhook-secret: <SHEETS_WEBHOOK_SECRET>
import crypto from 'node:crypto'
import { setupHeaders } from '@/lib/sheetsSync'

function secretMatches(received) {
  const expected = process.env.SHEETS_WEBHOOK_SECRET
  if (!expected || !received) return false
  const a = Buffer.from(received)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export async function POST(request) {
  if (!secretMatches(request.headers.get('x-webhook-secret'))) {
    return Response.json({ success: false, message: 'Unauthorized' }, { status: 401 })
  }
  const results = await setupHeaders()
  const failed = results.some((r) => r.error)
  return Response.json({ success: !failed, results }, { status: failed ? 500 : 200 })
}
