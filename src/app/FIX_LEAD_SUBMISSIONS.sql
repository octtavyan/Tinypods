-- =====================================================================
-- FIX: Allow anonymous users to submit leads via forms
-- =====================================================================
-- 
-- PROBLEM: Form submissions fail because anonymous users cannot write to kv_store
-- SOLUTION: Add RLS policy to allow anon users to INSERT leads (key starts with 'lead:')
--
-- Run this in your Supabase SQL Editor to fix the issue
-- =====================================================================

-- Allow anonymous users to insert leads (but only rows with keys starting with 'lead:')
DROP POLICY IF EXISTS "Allow public lead submissions" ON kv_store_c6f59878;
CREATE POLICY "Allow public lead submissions" 
  ON kv_store_c6f59878 
  FOR INSERT 
  TO anon
  WITH CHECK (key LIKE 'lead:%');

-- Allow anonymous users to update their own leads (in case they need to mark email as sent)
DROP POLICY IF EXISTS "Allow public lead updates" ON kv_store_c6f59878;
CREATE POLICY "Allow public lead updates" 
  ON kv_store_c6f59878 
  FOR UPDATE 
  TO anon
  USING (key LIKE 'lead:%')
  WITH CHECK (key LIKE 'lead:%');

-- Verify the policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'kv_store_c6f59878'
ORDER BY policyname;
