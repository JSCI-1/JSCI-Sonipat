# Raw Materials — Shared Real-Time Sync: Setup Guide

## What was changed

**File:** `src/components/QualityCheck/QualityCheck.jsx`  
**File:** `src/components/QualityCheck/QualityCheck.css`  
**New file:** `src/sql/009_rm_shared_sync_setup.sql`

The Raw Materials section now shares data across all operators in real time.  
When any operator selects the same **Received Date + Batch Number + Material**, they all see the same values and any change made by one operator instantly appears on the others' screens.

---

## Step 1: Run the database migration in Supabase

The sync relies on a table called `rm_ip_shared_draft`. Run the migration **once** to create it.

1. Open **Supabase Dashboard** → your project → **SQL Editor** → **New query**
2. Paste the entire contents of `src/sql/009_rm_shared_sync_setup.sql`
3. Click **Run**

The migration is idempotent — running it more than once is harmless.

**What the migration does:**
- Creates the `rm_ip_shared_draft` table (if it doesn't already exist)
- Enables `REPLICA IDENTITY FULL` so Supabase Realtime can broadcast row changes
- Adds the table to the `supabase_realtime` publication (required for real-time events)
- Creates open RLS policies so the browser client (anon key) can read and write
- Adds indexes for fast lookup by `(tab, log_date, batch_no, material)`

---

## Step 2: Verify Realtime is enabled for the table

In Supabase Dashboard:
1. Go to **Database** → **Replication**
2. Find `rm_ip_shared_draft` in the list
3. Confirm it shows "Enabled" under the `supabase_realtime` publication

If it isn't listed, run the migration again (the SQL migration handles this automatically).

---

## How it works

### Trigger for sync

Sync starts when **all three** fields are set:
- **Received Date** (date picker)
- **Batch Number** (text input)
- **Material** (dropdown)

Until all three have values, no sync runs (nothing is fetched or pushed).

### On first selection (Operator B opening an existing record)

1. The subscription effect fires immediately after all three fields are set.
2. It fetches the live shared draft from `rm_ip_shared_draft` for the exact `(Received Date, Batch Number, Material)` combination.
3. It also loads from `quality_control_records` (the finalized saved records) if no live draft exists.
4. All previously entered values fill in automatically — Operator B sees Operator A's work.

### Real-time updates

A Supabase Realtime subscription broadcasts INSERT and UPDATE events on `rm_ip_shared_draft` to every browser subscribed to the same identity. Changes made by Operator A appear on Operator B's screen within ~1 second (via Realtime) with a 15-second poll as fallback.

### Saving (auto-save)

Every ~900 ms after a field changes, the form is pushed to `rm_ip_shared_draft` using an optimistic-concurrency UPDATE (revision number check). If two operators edit the same field simultaneously:
- Both operators' changes are merged: **remote fills empty fields; local wins when both are non-empty**.
- Neither operator's work is silently dropped.

### After Save

When an operator clicks **Save**, the record goes to `quality_control_records` (permanent) and the shared draft is marked `finalized = true`. Other operators then see a banner explaining the record has been saved and they cannot save again for the same combination.

---

## UI changes

| Element | Description |
|---------|-------------|
| **"Loading shared data…"** | Appears briefly in the RM tab after all three fields are set while the initial fetch runs |
| **"Syncing ✓"** / **"Sharing…"** | Shown in the bottom action bar next to Save while auto-save is active |
| **"Sync error — will retry"** | Shown if a push fails; next keystroke or poll retries automatically |
| **"This record has already been saved"** | Banner when another operator finalized this combination |

---

## Testing

Open the application in two different browsers (or two incognito windows) and log in as two different operators.

**Test 1 — Load existing data**
1. Operator A: select Date → Batch → Material → enter values → click Save
2. Operator B: select the SAME Date + Batch + Material
3. All of Operator A's values must appear automatically in Operator B's form

**Test 2 — Real-time sync**
1. Both operators select the SAME Date + Batch + Material
2. Operator A enters a value in any field
3. Within ~1 second, that value appears in Operator B's form (without refreshing)
4. Operator B enters a different value in a different field
5. Operator A sees Operator B's value appear

**Test 3 — Page refresh persistence**
1. After data has been entered and saved, refresh the page
2. Select the same Date + Batch + Material
3. All saved values must reappear

**Test 4 — Simultaneous edits**
1. Both operators have the same Date + Batch + Material selected
2. Operator A edits field X, Operator B edits field Y at the same time
3. Both field X and field Y should show correct values on both screens
4. No values should be silently overwritten

---

## Existing data

The existing `quality_control_records` table is **not modified**. All historical records are preserved. The new `rm_ip_shared_draft` table is an additive working-draft layer that is separate from the permanent records.
