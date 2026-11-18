# TINYPODS Price System Documentation

## Overview
The TINYPODS price system uses a centralized configuration where prices are set once in the CMS and automatically flow through the entire application.

## Price Fields (for each model)

### Black Star Detail Page
- `baseStructurePriceVat` - Base structure price with VAT included
- `turnkeyPriceVat` - Turnkey (complete) price with VAT included

### Bunkie Detail Page
- `baseStructurePriceVat` - Base structure price with VAT included
- `turnkeyPriceVat` - Turnkey (complete) price with VAT included

## Price Flow Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CMS ADMIN EDITOR                         │
│  (PageEditorNew - black-star-detail / bunky-detail)        │
│                                                             │
│  ┌────────────────────────────────────────┐                │
│  │  PRICING CONFIGURATION (Highlighted)   │                │
│  │  • baseStructurePriceVat: €20,000     │                │
│  │  • turnkeyPriceVat: €30,000           │                │
│  └────────────────────────────────────────┘                │
│         ↓ SAVE TO SUPABASE DATABASE                        │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│                   SUPABASE DATABASE                         │
│  Table: page_sections                                       │
│  • pageId: 'black-star-detail'                             │
│  • content_en: { baseStructurePriceVat, turnkeyPriceVat }  │
│  • content_ro: { baseStructurePriceVat, turnkeyPriceVat }  │
└─────────────────────────────────────────────────────────────┘
                        ↓
        ┌───────────────┴───────────────┐
        ↓                               ↓
┌──────────────────┐          ┌──────────────────┐
│ ModelDetailPage  │          │  LandingPage     │
│                  │          │                  │
│ Loads prices     │          │ Loads prices     │
│ from CMS via     │          │ from CMS via     │
│ getSection()     │          │ getSection()     │
└──────────────────┘          └──────────────────┘
        ↓                               ↓
┌──────────────────────────────────────────────┐
│ DISPLAYS PRICES ON PAGE                      │
│ • Detail page hero: baseStructurePriceVat   │
│ • Configure tiles: both prices              │
└──────────────────────────────────────────────┘
        ↓
┌──────────────────────────────────────────────┐
│         CONTACTMODAL                         │
│  Receives prices as props:                   │
│  • blackStarBasePriceVat                     │
│  • blackStarTurnkeyPriceVat                  │
│  • bunkyBasePriceVat                         │
│  • bunkyTurnkeyPriceVat                      │
│                                              │
│  Uses prices in:                             │
│  • Model selection tiles                     │
│  • Configuration options                     │
│  • Lead form submission                      │
└──────────────────────────────────────────────┘
        ↓
┌──────────────────────────────────────────────┐
│            LEAD SUBMISSION                   │
│  Saves to database with:                     │
│  • Selected model name                       │
│  • Selected configuration (base/turnkey)     │
│  • Selected price (from CMS)                 │
└──────────────────────────────────────────────┘
```

## How to Update Prices

### Step 1: Edit in CMS
1. Go to Admin Dashboard
2. Click "Black Star Detail" or "Bunkie Detail"
3. Edit the **Pricing Configuration** section at the top:
   - **Base Structure Price (VAT included)**: e.g., €20,000
   - **Turnkey Price (VAT included)**: e.g., €30,000
4. Click "Save All Changes"

### Step 2: Automatic Propagation
The new prices will automatically update in:
- ✅ Model detail pages (both EN and RO)
- ✅ Landing page model cards
- ✅ Contact modal configuration tiles
- ✅ Lead form submissions
- ✅ Both languages (EN and RO display same price numbers)

## Code References

### 1. CMS Editor
**File:** `/components/PageEditorNew.tsx`
- Highlights price fields at the top
- Shows warning: "These prices are used throughout the system"
- Side-by-side EN/RO editing

### 2. Model Detail Page
**File:** `/components/ModelDetailPage.tsx`
```typescript
const [modelPrices, setModelPrices] = useState({
  blackStarBase: "€20,000",
  blackStarTurnkey: "€30,000",
  bunkyBase: "€14,520",
  bunkyTurnkey: "€21,780"
});

// Loads from CMS
const blackStarContent = await getSection("black-star-detail", "Detail Section");
setModelPrices({
  blackStarBase: blackStarContent?.baseStructurePriceVat,
  blackStarTurnkey: blackStarContent?.turnkeyPriceVat,
  ...
});
```

### 3. Contact Modal
**File:** `/components/ContactModal.tsx`
```typescript
const modelConfigs = {
  blackstar: {
    base: { priceVat: blackStarBasePriceVat },
    turnkey: { priceVat: blackStarTurnkeyPriceVat },
  },
  bunky: {
    base: { priceVat: bunkyBasePriceVat },
    turnkey: { priceVat: bunkyTurnkeyPriceVat },
  }
};
```

### 4. Landing Page
**File:** `/components/LandingPage.tsx`
```typescript
const [modelPrices, setModelPrices] = useState({
  blackStarBase: "€20,000",
  blackStarTurnkey: "€30,000",
  bunkyBase: "€14,520",
  bunkyTurnkey: "€21,780"
});

// Loads prices from both model detail pages
const [blackStarData, bunkyData] = await Promise.all([
  getSection("black-star-detail", "Detail Section"),
  getSection("bunky-detail", "Detail Section")
]);
```

## Database Structure

### Table: page_sections
```
id: uuid (primary key)
page_id: text (e.g., 'black-star-detail')
section_name: text (e.g., 'Detail Section')
content_en: jsonb
  {
    "name": "Black Star",
    "baseStructurePriceVat": "€20,000",
    "turnkeyPriceVat": "€30,000",
    "mainImage": [...],
    "galleryImages": [...],
    "specs": "..."
  }
content_ro: jsonb
  {
    "name": "Black Star",
    "baseStructurePriceVat": "€20,000",  // Same price, different currency symbol
    "turnkeyPriceVat": "€30,000",
    "mainImage": [...],
    "galleryImages": [...],
    "specs": "..."
  }
```

## Important Notes

⚠️ **Single Source of Truth**: Prices are stored only in the CMS (page_sections table). Never hardcode prices in components.

⚠️ **Both Languages Use Same Price**: The price value (e.g., €20,000) is the same in both EN and RO. Only surrounding text is translated.

⚠️ **Fallback Values**: Components have fallback prices in case CMS data fails to load, but these should match current CMS values.

⚠️ **Cache Invalidation**: After updating prices in CMS, users may need to refresh their browser to see changes (cache version: 5.0.3).

## Testing Checklist

When updating prices, verify they appear correctly in:
- [ ] Admin CMS editor (highlighted at top)
- [ ] Black Star detail page (hero section)
- [ ] Bunkie detail page (hero section)
- [ ] Landing page model cards
- [ ] Contact modal - Black Star base configuration
- [ ] Contact modal - Black Star turnkey configuration
- [ ] Contact modal - Bunkie base configuration
- [ ] Contact modal - Bunkie turnkey configuration
- [ ] Lead submission data
- [ ] Both English and Romanian languages

## Version History

- **5.0.3** - Current version with centralized price system
- **PageEditorNew** - Enhanced editor with highlighted pricing section
- **SimpleGallery** - Fixed for media display with price editing
