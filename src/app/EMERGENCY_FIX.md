# 🚨 EMERGENCY FIX: 401 Authorization Error

## Problem
- About Us page shows "Content not available"
- FAQ page shows "Content not available"  
- Admin tests show: `{"code":401,"message":"Missing authorization header"}`
- Edge Function exists but returns 401 for all requests

## Root Cause
**The Edge Function files are NOT deployed correctly in Supabase Dashboard.**

The 401 error is coming from Supabase's default auth check, not from your code. This means the function code isn't running at all!

---

## ✅ SOLUTION: Fresh Deployment

### Step 1: Delete Existing Function
1. Go to: https://supabase.com/dashboard/project/dxmhvjyiuidbtwamsuqv/functions
2. Find `make-server-c6f59878`
3. Click the **trash icon** to delete it completely
4. Confirm deletion

### Step 2: Create New Function
1. Click **"New Edge Function"**
2. Name it EXACTLY: `make-server-c6f59878`
3. You'll see 4 empty files:
   - `index.ts` (main file)
   - `kv_store.tsx` (if not, create it)
   - `email.tsx` (if not, create it)
   - `translate.tsx` (if not, create it)

### Step 3: Copy Files One by One

#### 📄 **File 1: index.ts** (748 lines - MOST IMPORTANT)

1. Open `/supabase/functions/super-endpoint/index.ts` in your code editor
2. Press `Ctrl+A` (or `Cmd+A` on Mac) to select ALL
3. Copy (`Ctrl+C` or `Cmd+C`)
4. Go to Supabase Dashboard → `index.ts` tab
5. Delete everything in it
6. Paste (`Ctrl+V` or `Cmd+V`)
7. **Verify line 1 says:** `import { Hono } from 'npm:hono@4';`
8. **Verify last line (748) says:** `Deno.serve(app.fetch);`

#### 📄 **File 2: kv_store.tsx**

1. Open `/supabase/functions/super-endpoint/kv_store.tsx`
2. Select all and copy
3. In Supabase Dashboard, click "Add file" or find `kv_store.tsx`
4. Paste the content
5. **Verify it uses:** `kv_store_c6f59878` (line 23)

#### 📄 **File 3: email.tsx**

1. Open `/supabase/functions/super-endpoint/email.tsx`
2. Select all and copy
3. In Supabase Dashboard, click "Add file" or find `email.tsx`
4. Paste the content

#### 📄 **File 4: translate.tsx**

1. Open `/supabase/functions/super-endpoint/translate.tsx`
2. Select all and copy
3. In Supabase Dashboard, click "Add file" or find `translate.tsx`
4. Paste the content

### Step 4: Verify Environment Variables

Go to: https://supabase.com/dashboard/project/dxmhvjyiuidbtwamsuqv/functions/make-server-c6f59878/settings

Make sure these are set:
- ✅ `SUPABASE_URL` (auto-set by Supabase)
- ✅ `SUPABASE_SERVICE_ROLE_KEY` (auto-set by Supabase)
- ✅ `RESEND_API_KEY` (you need to add this)
- ✅ `ADMIN_EMAIL` (you need to add this)
- ⚠️ `LIBRETRANSLATE_API_KEY` (optional for translation)

### Step 5: Deploy

1. Click the big **"Deploy"** button
2. Wait for "Deployment successful" message
3. **IMPORTANT:** Wait an additional 30-60 seconds for cold start

### Step 6: Test Immediately

Open these URLs in your browser (they should work WITHOUT auth):

```
https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/health
```
**Expected:** `{"status":"ok"}`

```
https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/version
```
**Expected:** `{"version":"1234567890"}`

### Step 7: Test in Admin Panel

1. Go to your website: `/admin`
2. Click **"Run All Tests"**
3. All tests should pass ✅

### Step 8: Test Public Pages

1. Go to: `/about`
2. Should load with content ✅
3. Go to: `/faq`
4. Should load with FAQs ✅

---

## 🔍 If Still Getting 401

### Option A: Check Function Logs
1. Go to: https://supabase.com/dashboard/project/dxmhvjyiuidbtwamsuqv/functions/make-server-c6f59878/logs
2. Look for any errors during deployment
3. Check if requests are even reaching the function

### Option B: Verify Function Authorization Settings
1. In Supabase Dashboard → Functions → `make-server-c6f59878` → Settings
2. Look for "Verify JWT" or "Authentication" setting
3. Make sure it's **DISABLED** (we handle auth in code, not at function level)

### Option C: Test with CURL (Bypass Browser)
```bash
curl -v https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/health
```

This will show you the exact response headers and help diagnose if it's a CORS issue.

---

## 🎯 Why This Happens

Supabase Edge Functions have TWO levels of auth:
1. **Function-level auth** (set in Dashboard settings) - This is causing the 401!
2. **Code-level auth** (in your index.ts) - Your code checks `Authorization` header for admin routes

**Solution:** Disable function-level auth, let your code handle it.

---

## ✅ Expected Behavior After Fix

### Public Routes (No Auth Required):
- ✅ `GET /health` → `{"status":"ok"}`
- ✅ `GET /version` → `{"version":"123"}`
- ✅ `GET /pages` → `{"pages":[...]}`
- ✅ `GET /pages/:pageId` → `{"page":{...}}`
- ✅ `GET /pages/:pageId/sections` → `{"sections":[...]}`
- ✅ `GET /pages/:pageId/sections/:name` → `{"section":{...}}`
- ✅ `POST /contact` → `{"success":true}`

### Admin Routes (Auth Required):
- 🔒 `POST /initialize` → Requires auth
- 🔒 `PUT /pages/:pageId/sections/:name` → Requires auth
- 🔒 `POST /media/upload` → Requires auth
- 🔒 `GET /leads` → Requires auth

---

## 📞 Last Resort

If nothing works, the problem might be with Supabase's Edge Function configuration for your project. In that case:

1. Try deploying with a DIFFERENT function name (e.g., `tinypods-api`)
2. Update `/utils/api-url.ts` to point to the new name
3. Deploy and test again

---

## ⏱️ Timeline

- **Step 1-3:** 10 minutes (copying files)
- **Step 4:** 2 minutes (env vars)
- **Step 5:** 1 minute (deploy)
- **Step 6-8:** 5 minutes (testing)

**Total: ~20 minutes to fix everything**
