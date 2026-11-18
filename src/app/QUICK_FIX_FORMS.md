# 🚀 Quick Fix - Form Submissions Not Saving

## ⚡ The Problem
Forms send emails but don't save leads to database and show error messages.

## ✅ The Solution (2 Minutes)

### Step 1: Run This SQL
1. Go to: https://supabase.com/dashboard/project/dxmhvjyiuidbtwamsuqv/sql/new
2. Paste this SQL:

```sql
-- Allow anonymous users to submit leads via forms
DROP POLICY IF EXISTS "Allow public lead submissions" ON kv_store_c6f59878;
CREATE POLICY "Allow public lead submissions" 
  ON kv_store_c6f59878 
  FOR INSERT 
  TO anon
  WITH CHECK (key LIKE 'lead:%');

DROP POLICY IF EXISTS "Allow public lead updates" ON kv_store_c6f59878;
CREATE POLICY "Allow public lead updates" 
  ON kv_store_c6f59878 
  FOR UPDATE 
  TO anon
  USING (key LIKE 'lead:%')
  WITH CHECK (key LIKE 'lead:%');
```

3. Click **Run**

### Step 2: Test It
1. Go to https://www.tinypods.ro/contact
2. Submit the contact form
3. ✅ Should see success message
4. ✅ Lead should appear in Admin → Leads Management

## 🔍 What This Does
- Allows public users to save form submissions to database
- Only affects leads (keys starting with `lead:`)
- Keeps all other CMS content secure
- Code improvements add automatic retry logic

## 📝 Full Documentation
See `/FORM_SUBMISSION_FIX.md` for detailed explanation and testing steps.
