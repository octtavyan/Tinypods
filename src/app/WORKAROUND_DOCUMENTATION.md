# Contact Form Field Swap Workaround

## Issue
The Supabase Edge Function deployment in Figma Make environment is not updating with code changes. The deployed backend has old code that incorrectly stores the `type` field (project type) in the `additionalInfo` database column instead of the user's `message`.

## Solution
Implemented a **field swap workaround** in the frontend (`/components/ContactModal.tsx`) that swaps the fields before sending to the backend:

### Current Implementation (WORKAROUND ACTIVE)
```typescript
const payload = {
  name: formData.name,
  email: formData.email,
  phone: fullPhoneNumber,
  location: formData.location || 'Not specified',
  type: formData.message || 'No message provided',    // SWAPPED: User's message
  modelName: selectedModel || 'Not specified',
  configuration: modelInfo || 'Not specified',
  message: formData.type || 'Not specified',          // SWAPPED: Project type
};
```

### How It Works
1. User types their message in the "Additional Message" textarea
2. Frontend stores it in `formData.message`
3. Before sending, we send `formData.message` as the `type` field
4. Old backend code does: `additionalInfo = type`
5. Result: User's message is correctly stored in `additionalInfo` ✅

### When Backend Redeploys Correctly
When the backend eventually redeploys with the fixed code (which properly uses `additionalInfo = message`), you'll need to:

1. **Remove the field swap** and restore normal field mapping:
```typescript
const payload = {
  name: formData.name,
  email: formData.email,
  phone: fullPhoneNumber,
  location: formData.location || 'Not specified',
  type: formData.type || 'Not specified',             // CORRECT: Project type
  modelName: selectedModel || 'Not specified',
  configuration: modelInfo || 'Not specified',
  message: formData.message || '',                    // CORRECT: User's message
};
```

2. **Test thoroughly** by:
   - Submitting a test form with a unique message
   - Checking the email shows the correct message
   - Checking the CMS shows the message in the "Message" column
   - Verifying the project type appears separately

## Phone Number Validation

### ContactModal (Configure Button)
- **Exact digit match validation**: Must match the selected country's mobile digit requirement
- **Country-specific**: Uses country phone codes with exact digit counts
- **Example**: Romania (+40) requires exactly 9 digits (752109002) - NOT 10 with leading 0

### ContactPage (/contact route)
- **Minimum digit validation**: At least 9 digits required
- **Simpler validation**: No country selector, basic phone field
- **Error message**: Shows if less than 9 digits entered

## Files Modified
- `/components/ContactModal.tsx` - Field swap logic + exact phone validation
- `/components/ContactPage.tsx` - Phone required + minimum digit validation
- `/supabase/functions/server/index.tsx` - Backend has correct code (waiting for deployment)

## Status
✅ **WORKAROUND ACTIVE** - Do not remove until backend redeploys correctly  
✅ **Phone validation** - Both forms now require phone with proper validation  
📝 Last Updated: February 8, 2026  
🔧 Debug logs removed from production code