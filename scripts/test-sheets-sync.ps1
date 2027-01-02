# Sends one fake record per synced table to the live /api/sheets-sync route,
# then sends a DELETE for each to clear the row again.
# Usage:  powershell -File scripts\test-sheets-sync.ps1
# You are prompted for SHEETS_WEBHOOK_SECRET (input is hidden).

param([string]$Domain = 'jsci-sonipat.vercel.app')

$secure = Read-Host 'SHEETS_WEBHOOK_SECRET' -AsSecureString
$secret = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
$url = "https://$Domain/api/sheets-sync"
$headers = @{ 'x-webhook-secret' = $secret; 'Content-Type' = 'application/json' }
$id = 999999999

$tables = 'quality_control_records','coa_issued','coa_batch_entry','dryer_logs',
          'slurry_operator_job_cards','slurry_operator_motor_amp','process_job_cards','batch_traceability',
          'slurry_consumption','thermopack_job_cards','motor_amp_status'

function Send($type, $table, $record, $old) {
  $body = @{ type = $type; table = $table; record = $record; old_record = $old } | ConvertTo-Json -Depth 5
  try {
    $r = Invoke-RestMethod -Method Post -Uri $url -Headers $headers -Body $body
    "{0,-8} {1,-26} OK   {2}" -f $type, $table, ($r | ConvertTo-Json -Compress)
  } catch {
    "{0,-8} {1,-26} FAIL {2} {3}" -f $type, $table, $_.Exception.Message, $_.ErrorDetails.Message
  }
}

foreach ($t in $tables) {
  $rec = @{ id = $id; test = 'sheets-sync test row'; created_at = (Get-Date).ToString('o') }
  Send 'INSERT' $t $rec $null   # expect "appended"
  Send 'UPDATE' $t $rec $null   # expect "updated" (same id)
  Send 'DELETE' $t $null @{ id = $id }   # expect "cleared"
}
