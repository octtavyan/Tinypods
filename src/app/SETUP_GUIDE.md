# Backend CMS Setup Guide

## Overview
Your website now has a complete Content Management System (CMS) with:
- 🔐 Secure login authentication
- 📄 Page management dashboard
- ✏️ Edit mode for sections with live preview
- 💾 Supabase database for persistence
- 🖼️ Image slider with customizable images

## Quick Start

### 1. Database Setup

When you first log in as admin, you'll see instructions to set up your Supabase database. Follow these steps:

1. Go to your Supabase project dashboard
2. Click on "SQL Editor" in the left sidebar
3. Click "New Query"
4. Copy and paste this SQL:

```sql
-- Create pages table
CREATE TABLE pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create sections table
CREATE TABLE sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id UUID REFERENCES pages(id) ON DELETE CASCADE,
  section_name TEXT NOT NULL,
  section_order INTEGER NOT NULL,
  content JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;

-- Create policies (Allow all operations for authenticated users)
CREATE POLICY "Allow authenticated users to read pages" ON pages
  FOR SELECT USING (true);

CREATE POLICY "Allow authenticated users to modify pages" ON pages
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read sections" ON sections
  FOR SELECT USING (true);

CREATE POLICY "Allow authenticated users to modify sections" ON sections
  FOR ALL USING (auth.role() = 'authenticated');

-- Insert default landing page
INSERT INTO pages (name, slug) 
VALUES ('Landing Page', 'landing-page');

-- Insert hero section
INSERT INTO sections (page_id, section_name, section_order, content)
SELECT p.id, 'Hero Section', 1, 
  '{"heading": "modern quality solutions", "subheading": "design-driven homes for modern life style", "image1": "", "image2": "https://images.unsplash.com/photo-1627141234469-24711efb373c"}'::jsonb
FROM pages p WHERE p.slug = 'landing-page';
```

5. Click "Run" to execute the query
6. Return to your app and click "I've set up the database - Continue"

### 2. Create Admin Account

1. Go to your Supabase project dashboard
2. Click on "Authentication" in the left sidebar
3. Click "Add user" → "Create new user"
4. Enter an email and password (e.g., admin@example.com)
5. Click "Create user"

### 3. Access the CMS

**Public Website:**
- Visit your website normally to see the public landing page
- Click the "Admin Login" button in the bottom right corner

**Admin Login:**
- Enter your admin credentials (created in step 2)
- You'll be redirected to the dashboard

## How to Use the CMS

### Dashboard
- View all pages in your website
- Click "Edit Page" to modify content

### Edit Mode
- **Hero Section** - Currently available with fields:
  - Main Heading
  - Subheading
  - Background Image 1 URL
  - Background Image 2 URL
  
- Click "Save Changes" at the top to persist your edits
- Click "Back to Dashboard" to return to the page list

### Adding More Sections
As you build more sections, they will automatically appear in the editor. To add a new section:

1. Insert into the database:
```sql
INSERT INTO sections (page_id, section_name, section_order, content)
SELECT p.id, 'New Section Name', 2, 
  '{"field1": "value1", "field2": "value2"}'::jsonb
FROM pages p WHERE p.slug = 'landing-page';
```

2. Update the `PageEditor.tsx` component to add edit fields for the new section

## Database Structure

### Pages Table
- `id`: Unique identifier
- `name`: Display name (e.g., "Landing Page")
- `slug`: URL-friendly identifier (e.g., "landing-page")
- `created_at`: Timestamp

### Sections Table
- `id`: Unique identifier
- `page_id`: References the page this section belongs to
- `section_name`: Display name (e.g., "Hero Section")
- `section_order`: Order of appearance on the page
- `content`: JSON object with section-specific fields
- `created_at`: Timestamp

## Features

✅ **Secure Authentication** - Only authorized users can access the CMS
✅ **Real-time Updates** - Changes are immediately visible after saving
✅ **Image Slider** - Automatic rotation between 2 background images
✅ **Flexible Content** - JSON-based content storage for any structure
✅ **Scalable** - Easily add more pages and sections

## Next Steps

1. Build additional sections (Products, About, Contact, etc.)
2. Add them to the database
3. Update the editor to support new section types
4. They'll automatically appear in both the public view and CMS

## Security Notes

⚠️ **Important:** This is a prototype system. For production:
- Use proper environment variable management
- Implement role-based access control
- Add file upload functionality for images
- Validate all user inputs
- Use HTTPS in production
- Regular database backups
