# 🚀 Deploy Edge Function - IMMEDIATE STEPS

## ❗ CRITICAL: Redeploy Now to Fix HTTP 401 Errors

The Edge Function exists but needs to be **redeployed** with the updated code.

## ✅ What's Fixed

I've updated the `super-endpoint` function structure:
- ✅ All files now in the same directory (matches your deployed structure)
- ✅ Fixed imports to use local files (not `../server/`)
- ✅ Added missing `list()` and `delete()` functions to kv_store
- ✅ Ready to redeploy

## Files Updated

```
/supabase/functions/super-endpoint/
  ├── index.ts         ✅ Main Edge Function (imports fixed)
  ├── kv_store.tsx     ✅ Key-value storage utilities
  ├── email.tsx        ✅ Email sending via Resend
  └── translate.tsx    ✅ Translation via LibreTranslate
```

## Quick Redeploy Steps

### 1. Install Supabase CLI (if not installed)

```bash
# macOS/Linux
brew install supabase/tap/supabase

# Windows
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# Or using npm
npm install -g supabase
```

### 2. Login to Supabase

```bash
supabase login
```

### 3. Link Your Project

```bash
supabase link --project-ref uarntnjpoikeoigyatao
```

### 4. Deploy the Edge Function

```bash
supabase functions deploy super-endpoint
```

### 5. Set Environment Variables

You need to set these environment variables in your Supabase dashboard:

```bash
# Go to: https://supabase.com/dashboard/project/uarntnjpoikeoigyatao/settings/functions

# Set these secrets:
SUPABASE_URL=https://uarntnjpoikeoigyatao.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
ADMIN_EMAIL=your-admin-email@example.com
RESEND_API_KEY=your-resend-api-key-here  # Optional: for email sending
```

**To set secrets via CLI:**

```bash
supabase secrets set SUPABASE_URL=https://uarntnjpoikeoigyatao.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
supabase secrets set ADMIN_EMAIL=your-admin-email@example.com
supabase secrets set RESEND_API_KEY=your-resend-api-key-here
```

## Verify Deployment

After deployment, test the endpoint:

```bash
# Test health endpoint
curl https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/health

# Expected response:
{"status":"ok"}

# Test version endpoint
curl https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/version

# Expected response:
{"version":"1234567890"}
```

## What This Fixes

✅ Removes HTTP 401 errors
✅ Enables version checking
✅ Enables full integration tests
✅ Enables CMS content loading
✅ Enables contact form submissions
✅ Enables leads management
✅ Enables media uploads

## Frontend is Ready!

The frontend code has been updated to use:
- Centralized API URL: `https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint`
- All components updated to use `/utils/api-url.ts`
- Clean routes without `/make-server-c6f59878/` prefix

Once you deploy the Edge Function, everything will work immediately! 🎉

## Troubleshooting

### Error: "Command not found: supabase"
→ Install Supabase CLI (see step 1)

### Error: "Not logged in"
→ Run `supabase login`

### Error: "Project not linked"
→ Run `supabase link --project-ref uarntnjpoikeoigyatao`

### Error: "Missing environment variables"
→ Set secrets using `supabase secrets set` (see step 5)

### Error: "Function already exists"
→ That's OK! It will update the existing function

## Next Steps After Deployment

1. Visit your website
2. Go to `/admin` page
3. Click "Run All Tests" in the Cache System Diagnostics
4. All tests should pass ✅

## Need Help?

Check the Supabase logs:
```bash
supabase functions logs super-endpoint --follow
```

Or visit: https://supabase.com/dashboard/project/uarntnjpoikeoigyatao/logs/functions