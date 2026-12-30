// Receives Supabase Database Webhooks and mirrors rows into Google Sheets.
import crypto from 'node:crypto'
import { syncRecord, SHEET_MAP } from '@/lib/sheetsSync'

function secretMatches(received) {
  const expected = process.env.SHEETS_WEBHOOK_SECRET
  if (!expected || !received) return false
  const a = Buffer.from(received)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// Open /api/sheets-sync in a browser to check the route is live and configured.
// Shows only true/false per setting, never the values.
export async function GET() {
  const configured = Object.fromEntries(
    [
      'GOOGLE_SERVICE_ACCOUNT_KEY_BASE64',
      'SHEETS_WEBHOOK_SECRET',
      ...new Set(Object.values(SHEET_MAP).map((t) => t.env)),
    ].map((name) => [name, Boolean(process.env[name])])
  )
  const tables = Object.fromEntries(
    Object.entries(SHEET_MAP).map(([table, t]) => [table, { spreadsheet_env: t.env, tab: t.tab }])
  )
  return new Response(JSON.stringify({ status: 'sheets-sync route is live', configured, tables }, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function POST(request) {
  if (!secretMatches(request.headers.get('x-webhook-secret'))) {
    return Response.json({ success: false, message: 'Unauthorized' }, { status: 401 })
  }

  let payload
  try {
    payload = await request.json()
  } catch {
    return Response.json({ success: false, message: 'Invalid JSON' }, { status: 400 })
  }

  try {
    const result = await syncRecord({
      table: payload.table,
      type: payload.type,
      record: payload.record,
      oldRecord: payload.old_record,
    })
    return Response.json({ success: true, ...result })
  } catch (err) {
    console.error('sheets-sync failed:', payload?.table, err.message)
    return Response.json({ success: false, message: err.message }, { status: 500 })
  }
}
