# 🚀 Edge Function Deployment Guide

## Current Status: 404 Error on /version endpoint

**Problem:** The Edge Function exists but routes aren't working
**Solution:** Ensure files are correctly copied to Supabase Dashboard

---

## ✅ Step-by-Step Deployment

### 1. Access Supabase Dashboard
URL: https://supabase.com/dashboard/project/dxmhvjyiuidbtwamsuqv/functions

### 2. Function Name
**MUST BE:** `make-server-c6f59878`

### 3. File Structure in Supabase Dashboard

```
make-server-c6f59878/
├── index.ts          ← Main routing file (REQUIRED)
├── kv_store.tsx      ← Database operations
├── email.tsx         ← Email sending
└── translate.tsx     ← Translation API
```

---

## 📄 Files to Copy

### File 1: index.ts (748 lines)

**Source:** `/supabase/functions/super-endpoint/index.ts`

**Important Lines to Verify:**
- Line 1: `import { Hono } from 'npm:hono@4';`
- Line 35: `app.get("/health", (c) => {`
- Line 213: `app.get("/version", async (c) => {`
- Line 748: `Deno.serve(app.fetch);`

**Test:** After deploying, test `https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/health`

### File 2: kv_store.tsx

**Source:** `/supabase/functions/super-endpoint/kv_store.tsx`

**Critical:** Uses table name `kv_store_c6f59878`

### File 3: email.tsx

**Source:** `/supabase/functions/super-endpoint/email.tsx`

**Required:** `RESEND_API_KEY` environment variable

### File 4: translate.tsx

**Source:** `/supabase/functions/super-endpoint/translate.tsx`

**Required:** `LIBRETRANSLATE_API_KEY` environment variable (optional)

---

## 🧪 Testing After Deployment

### Test 1: Health Check (No Auth Required)
```bash
curl https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/health
```

**Expected:** `{"status":"ok"}`

### Test 2: Version Endpoint
```bash
curl https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/version
```

**Expected:** `{"version":"1234567890123"}`

### Test 3: 404 Handler
```bash
curl https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/nonexistent
```

**Expected:** `{"error":"Not found"}`

---

## 🚨 Common Issues

### Issue 1: Still Getting 404

**Cause:** Files not deployed correctly

**Fix:**
1. Delete function completely
2. Create new function with exact name: `make-server-c6f59878`
3. Copy all 4 files fresh
4. Deploy
5. Wait 30 seconds for cold start

### Issue 2: Function Times Out

**Cause:** Cold start (first request after deployment)

**Fix:** Wait 10-30 seconds and try again

### Issue 3: CORS Errors

**Cause:** Missing CORS headers

**Fix:** Verify line 12-21 in index.ts has CORS middleware

### Issue 4: Import Errors

**Cause:** Missing dependencies in imports

**Fix:** Verify these imports at top of index.ts:
```typescript
import { Hono } from 'npm:hono@4';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'jsr:@supabase/supabase-js@2';
```

---

## 🎯 Final Verification

After deployment, run these commands in browser console on your website:

```javascript
// Test 1: Health
fetch('https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/health')
  .then(r => r.json())
  .then(console.log);

// Test 2: Version
fetch('https://dxmhvjyiuidbtwamsuqv.supabase.co/functions/v1/make-server-c6f59878/version')
  .then(r => r.json())
  .then(console.log);
```

Both should return valid JSON responses.

---

## 📞 If Still Not Working

1. Check Supabase Function Logs:
   https://supabase.com/dashboard/project/dxmhvjyiuidbtwamsuqv/functions/make-server-c6f59878/logs

2. Verify environment variables are set:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`
   - `ADMIN_EMAIL`

3. Try deploying via Supabase CLI instead of Dashboard (more reliable)

---

## ✅ Success Checklist

- [ ] Function named exactly `make-server-c6f59878`
- [ ] All 4 files copied (index.ts, kv_store.tsx, email.tsx, translate.tsx)
- [ ] Deployed successfully
- [ ] Waited 30 seconds for cold start
- [ ] `/health` endpoint returns `{"status":"ok"}`
- [ ] `/version` endpoint returns `{"version":"..."}`
- [ ] Admin panel tests all pass
