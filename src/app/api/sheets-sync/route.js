// Receives Supabase Database Webhooks and mirrors rows into Google Sheets.
import crypto from 'node:crypto'
import { syncRecord } from '@/lib/sheetsSync'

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
