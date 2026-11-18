# 🚀 AUTOMATIC CACHE VERSION SYSTEM

## Quick Start - How to Use

### When Making Changes to the Website:

**1. Open `/utils/cache-version.ts`**

**2. Increment the `APP_VERSION` number:**

```typescript
// Before
export const APP_VERSION = '1.0.0';

// After your changes
export const APP_VERSION = '1.0.1';  // ← CHANGE THIS!
```

**3. Save the file**

**4. That's it! ✅**
- All users will automatically get their cache cleared on their next visit
- Fresh content loads immediately
- No manual intervention needed

---

## When to Increment Version

### ✅ ALWAYS Increment When:
- 🔄 **CMS Content Updates** - Changed text, images, or media
- 💰 **Pricing Updates** - Model prices changed
- 🏗️ **Component Structure Changes** - Modified React components
- 🎨 **Style/Design Updates** - Changed layouts or themes
- 🐛 **Bug Fixes** - Fixed issues affecting cached data
- ✨ **New Features** - Added new sections or functionality
- 📝 **Content Schema Changes** - Modified data structures

### ❌ DON'T Increment When:
- Minor typo fixes in code comments
- Developer-only changes (no user impact)
- Backend-only changes

---

## Version Numbering Guide

Use semantic versioning: `MAJOR.MINOR.PATCH`

```
1.0.0 → 1.0.1  (Small fixes, content updates)
1.0.1 → 1.1.0  (New features, significant updates)
1.1.0 → 2.0.0  (Major redesigns, breaking changes)
```

**Examples:**
```typescript
'1.0.0' → '1.0.1'  // Fixed contact form bug
'1.0.1' → '1.0.2'  // Updated model prices
'1.0.2' → '1.1.0'  // Added new FAQ section
'1.1.0' → '2.0.0'  // Complete homepage redesign
```

---

## How It Works Automatically

### On Every Page Load:
1. ✅ App checks stored version vs current version
2. 🔄 If versions don't match → **Clear cache automatically**
3. 💾 Store new version number
4. 🎉 User sees fresh content

### What Gets Cleared:
- ✅ CMS content cache (images, text, data)
- ✅ localStorage cache
- ✅ sessionStorage cache
- ❌ Auth tokens (preserved - users stay logged in)

---

## Admin Panel Features

### Manual Cache Clear Button
Located in **AdminDashboard** navigation bar:
- 🔥 **Orange flame icon** button
- Clears cache for ALL users immediately
- Use when you make content changes in CMS
- Shows success toast notification

### Force Clear Function
```typescript
import { forceClearCache } from '../utils/cache-version';

// Clear cache manually
forceClearCache();
```

---

## Technical Details

### Files Modified:
```
/utils/cache-version.ts       ← VERSION NUMBER HERE
/App.tsx                       ← Auto-check on load
/components/AdminDashboard.tsx ← Manual clear button
/components/AdminNavigation.tsx ← Clear cache UI
```

### Implementation:
```typescript
// In App.tsx - runs on every page load
useEffect(() => {
  const cacheCleared = checkAndClearCache();
  if (cacheCleared) {
    console.log(`✅ All users now on version ${getAppVersion()}`);
  }
}, []);
```

### Cache Version Storage:
```typescript
localStorage.setItem('tinypods_app_version', '1.0.0');
```

---

## Console Messages

### Version Match (No Action):
```
// Silent - no console output
```

### Version Changed (Cache Cleared):
```
🔄 Version changed: 1.0.0 → 1.0.1
🧹 Clearing all cache...
✅ Cache cleared successfully!
✅ All users now on version 1.0.1
```

---

## Mobile & Desktop Behavior

### Desktop:
- ✅ Cache clears on next page refresh
- ✅ Instant for new visitors

### Mobile:
- ✅ Cache clears when app reopens
- ✅ Works on all browsers (Chrome, Safari, Firefox)
- ✅ No manual refresh needed

---

## Example Workflow

### Scenario: You updated model prices in CMS

**Step 1:** Make changes in AdminDashboard
```
Black Star: €20,000 → €22,000
```

**Step 2:** Open `/utils/cache-version.ts`
```typescript
export const APP_VERSION = '1.0.1'; // Was 1.0.0
```

**Step 3:** Save file

**Step 4:** Test
- Open website in incognito
- Check prices show €22,000 ✅
- Check console for cache clear message ✅

**Done!** All users will see new prices on next visit.

---

## Advanced: Manual Control

### Check Version
```typescript
import { getAppVersion, getStoredVersion } from '../utils/cache-version';

console.log('Current:', getAppVersion());     // '1.0.1'
console.log('Stored:', getStoredVersion());    // '1.0.0'
```

### Force Clear for All Users
```typescript
import { forceClearCache } from '../utils/cache-version';

forceClearCache(); // Clears immediately
```

---

## Troubleshooting

### Problem: Users still see old content
**Solution:**
1. Check version was actually incremented
2. Hard refresh (Ctrl+Shift+R / Cmd+Shift+R)
3. Use Admin "Clear Cache" button (flame icon)

### Problem: Auth token cleared
**Solution:**
- Auth tokens are automatically preserved
- Users won't be logged out
- Check `checkAndClearCache()` preserves tokens

### Problem: Need to force clear RIGHT NOW
**Solution:**
- Use Admin Dashboard flame icon 🔥
- Or increment version number
- Or have users hard refresh

---

## Best Practices

### ✅ DO:
- Increment version after CMS content updates
- Use clear commit messages: "v1.0.1: Updated pricing"
- Test in incognito after version bump
- Document major version changes

### ❌ DON'T:
- Increment version for every tiny change
- Forget to increment after CMS edits
- Skip version updates for "small" changes
- Use random version numbers

---

## Summary

**Making changes to the website?**
1. Open `/utils/cache-version.ts`
2. Change `APP_VERSION = '1.0.X'` to next number
3. Save file
4. Done! ✅

**All users automatically get fresh content on next visit!**

---

## Future Enhancements (Optional)

### Database-Backed Versioning:
- Store version in Supabase
- Check version via API
- Instant cross-device cache clear

### Service Worker Integration:
- Offline cache support
- Background cache updates
- Push notifications for updates

### Admin Dashboard Features:
- Version history log
- Rollback to previous version
- Scheduled cache clears
- User cache status monitoring
