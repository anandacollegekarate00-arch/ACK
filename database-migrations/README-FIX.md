# ⚠️ IMPORTANT: Run This SQL Fix

## Issue

The error `column "action_type" of relation "linking_audit" does not exist` happens because the `linking_audit` table uses column name `action` but the functions are trying to use `action_type`.

## Solution

Run the SQL file: `004-fix-linking-audit-column.sql`

## Steps to Fix:

1. **Go to Supabase Dashboard**
   - Open: https://supabase.com/dashboard
   - Select your project

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New query"

3. **Copy the SQL**
   - Open the file: `database-migrations/004-fix-linking-audit-column.sql`
   - Copy ALL the contents (Ctrl+A, Ctrl+C)

4. **Paste and Run**
   - Paste into the SQL Editor
   - Click "Run" button

5. **Verify Success**
   - You should see: "Success. No rows returned"
   - This means all 4 functions were updated successfully

## What Gets Fixed:

✅ `generate_linking_code()` - For creating linking codes  
✅ `revoke_linking_code()` - For revoking codes  
✅ `link_parent_student()` - For manually linking parents (the new feature!)  
✅ `remove_parent_student_link()` - For unlinking (this was throwing the error)

## After Running the Fix:

The admin panel will work correctly:

- ✅ Link parents to students
- ✅ Unlink parents from students
- ✅ No more "action_type" errors

---

**Status**: ✅ Superseded by `supabase/migrations/0023_reconcile_roles_security_and_parent_changes.sql` (apply `0023` in Supabase SQL Editor to reconcile all `linking_audit` functions).
