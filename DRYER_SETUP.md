# Dryer Operator - Supabase Integration Setup Guide

## Quick Start (3 Steps)

### Step 1: Run SQL Migration in Supabase
1. Open Supabase Dashboard: https://app.supabase.com/
2. Select your project
3. Go to **SQL Editor** (left sidebar)
4. Click **+ New Query**
5. Copy and paste the contents of `src/sql/004_dryer_tables.sql`
6. Click **Run** (green button)
7. ✅ You should see "Query successful" message

### Step 2: Restart Development Server
```bash
npm run dev
```
Server will reload with new Supabase integration active.

### Step 3: Test the Feature
1. Go to: http://localhost:3000/login
2. Enter a registered phone number (must exist in users table)
3. Click "Send OTP" and verify login
4. Navigate to Dryer Operator
5. Select "New Dryer"
6. Select a date
7. Enter some data for one hour
8. ✅ Data should save to Supabase

## Verification

### Verify Tables Were Created
1. In Supabase Dashboard, go to **Table Editor** (left sidebar)
2. Look for these new tables:
   - `dryer_hourly_draft`
   - `dryer_logs`

### Verify Data Is Being Stored
1. After entering data in the Dryer Operator form
2. Go to Supabase Dashboard → **Table Editor**
3. Click on `dryer_hourly_draft`
4. You should see your entries with:
   - `dryer_type`: "new" or "old"
   - `log_date`: the date you selected
   - `hour`: the hour you entered (e.g., "09:00")
   - `operator`: your phone number
   - `values`: the data you entered

### Test Multi-Operator Sharing
1. **Browser 1**: Login as operator (e.g., +919876543210)
   - Select Dryer and date
   - Enter data for one hour
   - Close the form

2. **Browser 2**: Login as different operator (e.g., +919000000000)
   - Select same Dryer and date
   - You should see the data entered by first operator
   - ✅ Data is shared!

## Troubleshooting

### "Cannot find module" Error
**Error:** `Module not found: Can't resolve '../hooks/useDraft'`

**Cause:** New files weren't detected by dev server

**Solution:**
```bash
# Stop dev server (Ctrl+C)
# Delete cache
rm -r .next
# Restart server
npm run dev
```

### "Supabase not configured" Error
**Error:** Message appears in form when trying to save

**Cause:** Environment variables not loaded

**Solution:**
1. Check `.env` file has:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```
2. Restart dev server
3. Try again

### Data Not Visible Between Operators
**Cause:** Tables not created in Supabase

**Solution:**
1. Go to Supabase SQL Editor
2. Run `src/sql/004_dryer_tables.sql` again
3. Verify no errors
4. Try entering data again

### "Only one log per dryer per date" Error on Submit
**Cause:** Another operator already submitted the final log for that date

**Solution:**
1. The existing log is locked from editing
2. Either:
   - Use a different date
   - Coordinate with other operators to work on different dates
   - Ask admin to review/unlock the previous log if needed

## Understanding the Data Structure

### dryer_hourly_draft Table
- **Used for:** Live data entry while operators are filling the form
- **Shared across:** All operators
- **Updated:** Every time an operator saves an hour
- **Example:**
  ```
  dryer_type: "new"
  log_date: "2024-12-20"
  hour: "10:00"
  shift: "Day"
  operator: "+919876543210"
  values: { temp_inlet: 85, pressure: 2.5, ... }
  ```

### dryer_logs Table
- **Used for:** Final daily record after operator submits
- **One per dryer per date:** Prevents duplicate submissions
- **Contains:** All 24 hours + summary totals
- **Example:**
  ```
  dryer_type: "new"
  log_date: "2024-12-20"
  operator: "+919876543210"
  log_rows: [ {...24 hour records...} ]
  ```

## How Data Flows

1. **Operator enters data** → Saved to browser localStorage (fast)
2. **Operator clicks "Save Hour"** → Sent to Supabase `dryer_hourly_draft`
3. **Other operators select same date** → Automatically loads from `dryer_hourly_draft`
4. **Other operators see the data** ✅ Shared!
5. **Operator submits log** → Final record created in `dryer_logs`

## Important Notes

### Data Persistence
- Data in `dryer_hourly_draft` can be edited by any operator until finalized
- Once operator clicks "Save Log Sheet", the data is locked in `dryer_logs`
- Previous operators can still view the locked data

### Operator Attribution
- Each entry tracks which operator (phone number) entered it
- Visible in the `operator` field
- Helps identify who entered what data

### Multiple Dryers
- "New Dryer" and "Old Dryer" are stored separately
- Same date can have data for both dryers
- Each dryer is completely independent

### Shift Separation
- Day shift: 08:00 – 19:00
- Night shift: 20:00 – 07:00
- Automatically derived from hour
- Keeps data organized by shift

## Support

If you encounter issues:
1. Check the Supabase Dashboard for database errors
2. Check browser console (F12) for client-side errors
3. Check terminal where `npm run dev` is running for server logs
4. Verify `.env` file has correct Supabase credentials
5. Ensure SQL migration ran without errors

## What's Different Now

### Before (Old Behavior)
- Data stored only in browser local storage
- Each operator saw only their own data
- Data lost when clearing cache/cookies
- Not accessible from other devices

### After (New Behavior)
- Data stored in Supabase database
- All operators see shared data for selected date
- Data persists even after clearing browser cache
- Accessible from any device with login
- Multiple operators can collaborate on same date
- Complete audit trail of who entered what

## Next Steps

1. ✅ Run the SQL migration
2. ✅ Test data entry and sharing
3. ✅ Verify data appears in Supabase
4. ✅ Test from multiple browsers/devices
5. ✅ Ready for production use!

---

**Questions?** Check the main artifact documentation or review the code comments in:
- `src/lib/supabaseClient.js` - Database client setup
- `src/hooks/useDraft.js` - Data persistence hook
- `src/components/DryerSection.jsx` - Integration points
