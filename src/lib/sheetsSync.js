// Google Sheets sync helper (server-side only).
// Auth uses a service account JWT signed with Node crypto, so no extra dependency is needed.
import crypto from 'node:crypto'

// table -> which spreadsheet (env var holding its ID) and which tab
export const SHEET_MAP = {
  quality_control_records: {
    env: 'SHEET_ID_QUALITY_CHECK',
    tab: 'quality_control',
    columns: ['id', 'tab', 'values', 'created_at', 'updated_at'],
  },
  coa_issued: {
    env: 'SHEET_ID_QUALITY_CHECK',
    tab: 'coa_issued',
    columns: ['id', 'coa_draft_id', 'certificate_no', 'party_key', 'template_version', 'snapshot', 'supersedes', 'issued_by', 'issued_at'],
  },
  coa_batch_entry: {
    env: 'SHEET_ID_QUALITY_CHECK',
    tab: 'coa_batch_entry',
    columns: ['id', 'coa_draft_id', 'source_record_id', 'batch_no', 'log_date', 'product', 'grade', 'dryer', 'loaded_values', 'position', 'created_at'],
  },
  dryer_logs: {
    env: 'SHEET_ID_DRYER',
    tab: 'dryer_logs',
    columns: [
      'id', 'dryer_type', 'log_date', 'shift', 'operator', 'incharge',
      'id_blower_dp', 'id_blower_mr', 'fd_blower_dp', 'fd_blower_mr', 'chamber_dp', 'fbd_pct_dp',
      'calibration_due', 'calibration_sensors',
      'fine_powder_bags', 'fine_powder_qty', 'fine_powder_total',
      'crust_papadi_bags', 'crust_papadi_qty', 'crust_papadi_total',
      'startup_bags', 'startup_qty', 'startup_total',
      'packed_production_bags', 'packed_production_qty', 'packed_production_total',
      'bags_per_hr_total', 'bags_per_hr_50_total', 'bags_50_wt_total', 'bags_1000_wt_total', 'kg_per_hr_total',
      'log_rows', 'field_ts', 'created_by', 'created_at', 'updated_at',
    ],
  },
  // Slurry operator page
  slurry_operator_job_cards: {
    env: 'SHEET_ID_SLURRY',
    tab: 'slurry_job_cards',
    columns: ['id', 'date', 'shift', 'operator_name', 'mills', 'operator', 'supervisor', 'manager', 'created_at'],
  },
  slurry_operator_motor_amp: {
    env: 'SHEET_ID_SLURRY',
    tab: 'slurry_motor_amp',
    columns: ['id', 'running_date', 'checked_by', 'remark', 'motor_data', 'created_at'],
  },
  // Batch operator page (Process Job Card, Batch Traceability, Slurry Consumption)
  process_job_cards: {
    env: 'SHEET_ID_BATCH',
    tab: 'process_job_cards',
    columns: ['id', 'date', 'shift', 'operator_name', 'batches', 'input_rows', 'operator', 'supervisor', 'manager', 'created_at'],
  },
  batch_traceability: {
    env: 'SHEET_ID_BATCH',
    tab: 'batch_traceability',
    columns: ['id', 'date', 'rows', 'total_hs1', 'total_hs2', 'total_hs3', 'total_nm', 'checked_by', 'approved_by', 'created_at'],
  },
  slurry_consumption: {
    env: 'SHEET_ID_BATCH',
    tab: 'slurry_consumption',
    columns: ['id', 'date', 'rows', 'created_at'],
  },
  thermopack_job_cards: {
    env: 'SHEET_ID_THERMOPACK',
    tab: 'thermopack_job_cards',
    columns: [
      'id', 'date', 'shift', 'operator', 'helper1', 'helper2', 'helper3', 'time_in', 'time_out',
      'coal_date', 'coal_qty', 'bugass_date', 'bugass_qty', 'coal_charged', 'bugass_charged', 'diesel_charged',
      'outlet_set_temp', 'expansion_tank_level', 'type_of_fuel', 'qty_fuel_used', 'date_of_last_boiler_cleaning',
      'total_running_hrs', 'consumption_per_hr', 'total_consumption', 'total_clinker_wt', 'dryer_in_use',
      'summary_15l', 'summary_10l', 'log_variant', 'log_rows_15l', 'log_rows_10l', 'remarks', 'field_ts',
      'created_at', 'updated_at',
    ],
  },
  motor_amp_status: {
    env: 'SHEET_ID_THERMOPACK',
    tab: 'motor_amp_status',
    columns: ['id', 'running_date', 'remark', 'motor_variant', 'motors_15l', 'motors_10l', 'created_at', 'updated_at'],
  },
}
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets'

let cachedToken = null // { value, expiresAt }

function b64url(input) {
  return Buffer.from(input).toString('base64url')
}

async function getAccessToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value

  // Service account JSON key, base64-encoded (same format used in the other JSCI project)
  const b64 = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_BASE64
  if (!b64) throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY_BASE64 is missing')
  const key = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'))
  const email = key.client_email
  const privateKey = key.private_key
  if (!email || !privateKey) throw new Error('Service account key is missing client_email or private_key')

  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64url(
    JSON.stringify({
      iss: email,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  )
  const signature = crypto
    .sign('RSA-SHA256', Buffer.from(`${header}.${claim}`), privateKey)
    .toString('base64url')

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claim}.${signature}`,
    }),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(`Google token error: ${json.error_description || json.error}`)

  cachedToken = { value: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 }
  return cachedToken.value
}

// Retries on rate limits (429) and Google-side errors (5xx) with increasing waits.
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000]

async function sheetsFetch(path, options = {}) {
  const token = await getAccessToken()
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${SHEETS_API}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    })
    const json = await res.json().catch(() => ({}))
    if (res.ok) return json

    const retryable = res.status === 429 || res.status >= 500
    if (retryable && attempt < RETRY_DELAYS_MS.length) {
      await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]))
      continue
    }
    throw new Error(`Sheets API ${res.status}: ${json.error?.message || 'request failed'}`)
  }
}

// 1-based column index -> letters (1 -> A, 27 -> AA)
function colLetter(n) {
  let s = ''
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

function cell(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') return JSON.stringify(value)
  return value
}

async function ensureTab(spreadsheetId, tab) {
  const meta = await sheetsFetch(`/${spreadsheetId}?fields=sheets.properties.title`)
  const exists = meta.sheets?.some((s) => s.properties.title === tab)
  if (exists) return
  await sheetsFetch(`/${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    body: JSON.stringify({ requests: [{ addSheet: { properties: { title: tab } } }] }),
  })
}

// Reads row 1, adds any record keys that are not yet headers, and returns the header list.
async function ensureHeaders(spreadsheetId, tab, keys, baseColumns = ['id']) {
  const range = encodeURIComponent(`${tab}!1:1`)
  const existing = await sheetsFetch(`/${spreadsheetId}/values/${range}`)
  const headers = existing.values?.[0] ? [...existing.values[0]] : []

  // `id` must always be column A because rows are looked up by it
  if (!headers.length) headers.push(...baseColumns)
  let changed = !existing.values?.[0]
  for (const key of keys) {
    if (!headers.includes(key)) {
      headers.push(key)
      changed = true
    }
  }
  if (changed) {
    await sheetsFetch(
      `/${spreadsheetId}/values/${encodeURIComponent(`${tab}!A1`)}?valueInputOption=RAW`,
      { method: 'PUT', body: JSON.stringify({ values: [headers] }) }
    )
  }
  return headers
}

async function findRowById(spreadsheetId, tab, id) {
  const range = encodeURIComponent(`${tab}!A:A`)
  const res = await sheetsFetch(`/${spreadsheetId}/values/${range}`)
  const rows = res.values || []
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) return i + 1 // 1-based sheet row
  }
  return null
}

export async function syncRecord({ table, type, record, oldRecord }) {
  const target = SHEET_MAP[table]
  if (!target) return { skipped: `table ${table} is not synced` }

  const spreadsheetId = process.env[target.env]
  if (!spreadsheetId) return { skipped: `${target.env} is not set` }

  const { tab } = target

  if (type === 'DELETE') {
    const id = oldRecord?.id
    if (id === undefined) return { skipped: 'no id on deleted record' }
    const row = await findRowById(spreadsheetId, tab, id)
    if (!row) return { skipped: 'row not found' }
    await sheetsFetch(
      `/${spreadsheetId}/values/${encodeURIComponent(`${tab}!A${row}:ZZ${row}`)}:clear`,
      { method: 'POST', body: '{}' }
    )
    return { cleared: row }
  }

  if (!record || record.id === undefined) return { skipped: 'no record id' }

  await ensureTab(spreadsheetId, tab)
  const headers = await ensureHeaders(spreadsheetId, tab, Object.keys(record), target.columns)
  const values = [headers.map((h) => cell(record[h]))]
  const row = await findRowById(spreadsheetId, tab, record.id)

  if (row) {
    const range = `${tab}!A${row}:${colLetter(headers.length)}${row}`
    await sheetsFetch(`/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      body: JSON.stringify({ values }),
    })
    return { updated: row }
  }

  await sheetsFetch(
    `/${spreadsheetId}/values/${encodeURIComponent(`${tab}!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    { method: 'POST', body: JSON.stringify({ values }) }
  )
  return { appended: true }
}

// Creates every tab and writes its header row. Safe to run repeatedly:
// existing headers are kept and only missing columns are added.
export async function setupHeaders() {
  const results = []
  for (const [table, target] of Object.entries(SHEET_MAP)) {
    const spreadsheetId = process.env[target.env]
    if (!spreadsheetId) {
      results.push({ table, tab: target.tab, skipped: `${target.env} is not set`  })
      continue
    }
    try {
      await ensureTab(spreadsheetId, target.tab)
      const headers = await ensureHeaders(spreadsheetId, target.tab, target.columns, target.columns)
      results.push({ table, tab: target.tab, columns: headers.length })
    } catch (err) {
      results.push({ table, tab: target.tab, error: err.message })
    }
  }
  return results
}