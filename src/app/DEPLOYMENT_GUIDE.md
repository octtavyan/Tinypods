# 🚀 TINYPODS Edge Function Deployment Guide

## ⚠️ CURRENT STATUS: Edge Function NOT DEPLOYED

The frontend is **100% ready** and configured correctly, but you're seeing HTTP 401 errors because the Edge Function hasn't been deployed to Supabase yet.

## ✅ What We've Done (Frontend is Ready!)

We've successfully consolidated all Edge Functions into **ONE** clean endpoint called `super-endpoint` and updated all frontend code to use it.

### Changes Made:

1. **Edge Function Routes** - Cleaned up all routes by removing the `/make-server-c6f59878/` prefix:
   - ✅ `/health` (was `/make-server-c6f59878/health`)
   - ✅ `/signup` (was `/make-server-c6f59878/signup`)
   - ✅ `/initialize` (was `/make-server-c6f59878/initialize`)
   - ✅ `/pages` (was `/make-server-c6f59878/pages`)
   - ✅ `/version` (was `/make-server-c6f59878/version`)
   - ✅ `/pages/:pageId` 
   - ✅ `/pages/:pageId/sections`
   - ✅ `/pages/:pageId/sections/:sectionName`
   - ✅ `/media/upload`
   - ✅ `/media/:filename`
   - ✅ `/media`
   - ✅ `/translate`
   - ✅ `/send-email`
   - ✅ `/send-email-v2`
   - ✅ `/cache/version`
   - ✅ `/contact`
   - ✅ `/test-email-config`
   - ✅ `/leads`
   - ✅ `/leads/:leadId`
   - ✅ `/leads/:leadId/status`
   - ✅ `/leads/test`
   - ✅ `/media/optimize-all`

2. **Central API URL** - Created `/utils/api-url.ts`:
   ```typescript
   export const API_URL = `https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint`;
   ```

3. **Updated All Frontend Components**:
   - ✅ PageEditor.tsx
   - ✅ ContactModal.tsx
   - ✅ MediaGallery.tsx
   - ✅ ImageUpload.tsx
   - ✅ SimpleGallery.tsx
   - ✅ SupabaseConnectionTest.tsx
   - ✅ LeadsManagement.tsx
   - ✅ PageEditorNew.tsx
   - ✅ CacheTestPanel.tsx

4. **Updated Project ID** to `uarntnjpoikeoigyatao`

## 📋 Deployment Steps

### Step 1: Deploy the Edge Function

Navigate to your Edge Functions directory and deploy:

```bash
cd supabase/functions
supabase functions deploy super-endpoint
```

### Step 2: Verify Deployment

Test the health endpoint:
```bash
curl https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/health
```

Expected response:
```json
{"status":"ok"}
```

### Step 3: Test the Version Endpoint

```bash
curl https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/version
```

Expected response:
```json
{"version":"1234567890"}
```

### Step 4: Delete Old Edge Functions (Optional)

Once you've confirmed `super-endpoint` is working, you can delete the old functions:

1. Go to your Supabase Dashboard
2. Navigate to Edge Functions
3. Delete these old functions:
   - `make-server-bbc0c5000`
   - `rapid-processor`
   - Any other old versions

**⚠️ IMPORTANT**: Only delete after confirming `super-endpoint` works!

## 🧪 Testing

### Frontend Testing:

1. **Health Check**: Visit `/admin` and check the cache test panel
2. **CMS**: Try editing content in the admin dashboard
3. **Contact Form**: Submit a test lead
4. **Media Upload**: Upload an image in the CMS
5. **Leads**: Check the leads management page

### Expected URL Format:

All API calls now use this clean format:
```
https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/[route]
```

Examples:
- `https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/health`
- `https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/version`
- `https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/pages`
- `https://uarntnjpoikeoigyatao.supabase.co/functions/v1/super-endpoint/leads`

## 🎯 Final Checklist

- [ ] `super-endpoint` deployed successfully
- [ ] Health check returns `{"status":"ok"}`
- [ ] Version endpoint returns a timestamp
- [ ] Frontend loads without console errors
- [ ] CMS editing works
- [ ] Contact form submissions work
- [ ] Leads management works
- [ ] Image uploads work
- [ ] Cache clearing works
- [ ] Old Edge Functions deleted (optional, after testing)

## 🔧 Troubleshooting

### Issue: "Function not found"
**Solution**: Make sure you deployed with the exact name `super-endpoint`

### Issue: "CORS errors"
**Solution**: Edge Function already has CORS configured, but verify the deployment succeeded

### Issue: "Timeout errors"
**Solution**: Edge Functions can take 10-30 seconds to cold start on first request

### Issue: "Authentication errors"
**Solution**: Verify the `publicAnonKey` is correct in `/utils/supabase/info.tsx`

## 📝 Notes

- The project ID is: `uarntnjpoikeoigyatao`
- The Edge Function name is: `super-endpoint`
- All routes are now clean without the old `/make-server-c6f59878/` prefix
- The frontend uses a centralized `API_URL` constant for consistency