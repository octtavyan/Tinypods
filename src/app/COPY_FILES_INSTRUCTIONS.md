# 📋 Manual Copy Instructions - Update Supabase Edge Function

## ✅ You Need to Copy 4 Files from Figma Make to Supabase Dashboard

### File Locations in Figma Make:
```
/supabase/functions/super-endpoint/
  ├── index.ts       ← Copy this (747 lines)
  ├── kv_store.tsx   ← Copy this (109 lines)
  ├── email.tsx      ← Copy this (52 lines)
  └── translate.tsx  ← Copy this (126 lines)
```

### Where to Paste in Supabase Dashboard:
```
Go to: https://supabase.com/dashboard/project/uarntnjpoikeoigyatao/functions

super-endpoint function
  ├── index.tsx      ← Replace with index.ts content
  ├── kv_store.tsx   ← Replace with kv_store.tsx content
  ├── email.tsx      ← Replace with email.tsx content
  └── translate.tsx  ← Replace with translate.tsx content
```

## 📝 Step-by-Step Process:

### 1. ✅ index.ts (Main file - 747 lines)
   - Open `/supabase/functions/super-endpoint/index.ts` in Figma Make
   - Copy ALL content (lines 1-748)
   - Go to Supabase Dashboard → super-endpoint → index.tsx
   - **Replace ALL content** with the copied code
   - Click "Save" or "Deploy"

### 2. ✅ kv_store.tsx (Database - 109 lines)
   - Open `/supabase/functions/super-endpoint/kv_store.tsx` in Figma Make
   - Copy ALL content (lines 1-109)
   - Go to Supabase Dashboard → super-endpoint → kv_store.tsx
   - **Replace ALL content** with the copied code
   - Click "Save"

### 3. ✅ email.tsx (Email sending - 52 lines)
   - Open `/supabase/functions/super-endpoint/email.tsx` in Figma Make
   - Copy ALL content (lines 1-52)
   - Go to Supabase Dashboard → super-endpoint → email.tsx
   - **Replace ALL content** with the copied code
   - Click "Save"

### 4. ✅ translate.tsx (Translation - 126 lines)
   - Open `/supabase/functions/super-endpoint/translate.tsx` in Figma Make
   - Copy ALL content (lines 1-126)
   - Go to Supabase Dashboard → super-endpoint → translate.tsx
   - **Replace ALL content** with the copied code
   - Click "Save"

## 🎯 Key Changes in These Files:

### In index.ts:
- ✅ Fixed imports: `./kv_store.tsx` instead of `../server/kv_store.tsx`
- ✅ Fixed imports: `./email.tsx` instead of `../server/email.tsx`
- ✅ Fixed imports: `./translate.tsx` instead of `../server/translate.tsx`
- ✅ Changed `kv.delete()` to `kv.del()` (line 675)
- ✅ All 24 API routes included
- ✅ Proper CORS handling
- ✅ Authentication checks

### In kv_store.tsx:
- ✅ Added `list()` function (needed for cache system)
- ✅ REMOVED the problematic `export const delete = del;` line (reserved keyword)
- ✅ Now only exports `del()` function (not `delete`)

### In email.tsx:
- ✅ Returns proper `{ success: true, data: ... }` format

### In translate.tsx:
- ✅ No changes needed (already correct)

## ✅ After Copying All Files:

1. Click "Deploy" button in Supabase Dashboard
2. Wait for deployment to complete (30-60 seconds)
3. Test the endpoint:
   ```bash
   curl https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/health
   ```
   Expected: `{"status":"ok"}`

4. Go to your website `/admin` page
5. Click "Run All Tests"
6. All tests should now pass ✅

## 🚨 Important Notes:

- **Delete ALL old content** before pasting new content
- **Don't mix** old and new code
- **Copy the ENTIRE file** - don't skip any lines
- **Watch for** the correct imports at the top of index.ts (should be `./` not `../server/`)

## ✅ Files Are Correct When:

Looking at the **top of index.ts**, you should see:
```typescript
import { Hono } from 'npm:hono@4';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';           // ✅ Correct
import { sendEmail } from './email.tsx';        // ✅ Correct
import { translateText } from './translate.tsx'; // ✅ Correct
```

**NOT** (wrong):
```typescript
import * as kv from '../server/kv_store.tsx';  // ❌ Wrong
```

## 🎉 Success Indicators:

After deployment, you'll see:
- ✅ No HTTP 401 errors
- ✅ Version endpoint returns a timestamp
- ✅ Cache tests all pass
- ✅ Green checkmarks in Cache System Diagnostics
- ✅ CMS content loads properly
- ✅ Contact forms work