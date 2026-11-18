import { supabase } from "./supabase/client";
import { projectId, publicAnonKey } from "./supabase/info";
import { API_URL } from "./api-url";
import { isCloudinaryConfigured, uploadToCloudinary, getCloudinaryConfig } from "./cloudinary";

const BUCKET_NAME = "media";

// ── Image optimization settings ──────────────────────────────
const MAX_WIDTH = 1920;   // Max dimension (keeps aspect ratio)
const MAX_HEIGHT = 1920;
const JPEG_QUALITY = 0.82; // Good balance of quality vs size
const WEBP_QUALITY = 0.82;

/**
 * Ensures the storage bucket exists (creates it if not).
 * Caches the check so it only runs once per session.
 */
let bucketChecked = false;

async function ensureBucket() {
  if (bucketChecked) return;

  try {
    const { data, error } = await supabase.storage.getBucket(BUCKET_NAME);
    if (error && error.message?.includes("not found")) {
      // Try to create the bucket via Edge Function (uses service role key)
      console.log(`Storage bucket "${BUCKET_NAME}" not found — requesting creation via Edge Function...`);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || publicAnonKey;
        await fetch(`${API_URL}/ensure-storage`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        console.log(`✅ Storage bucket creation requested`);
      } catch (e) {
        console.warn(
          `Could not auto-create bucket "${BUCKET_NAME}". Run SETUP_COMPLETE.sql in the Supabase SQL Editor.`
        );
      }
    }
  } catch (e) {
    console.warn("Bucket check failed:", e);
  }

  bucketChecked = true;
}

/**
 * Generates a unique file path for upload
 */
function generateFilePath(originalName: string, outputType: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const ext = outputType === "image/webp" ? "webp" : outputType === "image/png" ? "png" : "jpg";
  const safeName = originalName
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .substring(0, 50);
  return `cms/${timestamp}_${random}_${safeName}.${ext}`;
}

/**
 * Gets the public URL for a file in the storage bucket
 */
function getPublicUrl(filePath: string): string {
  return `https://${projectId}.supabase.co/storage/v1/object/public/${BUCKET_NAME}/${filePath}`;
}

// ── Image Optimization ───────────────────────────────────────

/**
 * Loads a File into an HTMLImageElement
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    const url = URL.createObjectURL(file);
    img.src = url;
    // Clean up object URL after load
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
  });
}

/**
 * Optimizes an image file:
 * - Resizes to max dimensions while keeping aspect ratio
 * - Converts to WebP (with JPEG fallback) for smaller file size
 * - Maintains visual quality
 * 
 * Skips optimization for GIFs (animated) and SVGs (vector).
 */
async function optimizeImage(file: File): Promise<{ blob: Blob; type: string }> {
  // Skip optimization for GIFs (may be animated) and SVGs (vector)
  if (file.type === "image/gif" || file.type === "image/svg+xml") {
    return { blob: file, type: file.type };
  }

  // Skip tiny files (< 50KB) — not worth optimizing
  if (file.size < 50 * 1024) {
    return { blob: file, type: file.type };
  }

  try {
    const img = await loadImage(file);

    let { width, height } = img;

    // Calculate new dimensions keeping aspect ratio
    if (width > MAX_WIDTH || height > MAX_HEIGHT) {
      const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    // Draw to canvas
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { blob: file, type: file.type };
    }

    // Use high quality rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);

    // Try WebP first (smaller), fall back to JPEG
    let blob = await canvasToBlob(canvas, "image/webp", WEBP_QUALITY);
    let targetType = "image/webp";

    // If WebP isn't supported or produced a larger file, try JPEG
    if (!blob || blob.size === 0) {
      blob = await canvasToBlob(canvas, "image/jpeg", JPEG_QUALITY);
      targetType = "image/jpeg";
    }

    if (!blob) {
      return { blob: file, type: file.type };
    }

    // For PNGs with transparency, keep as PNG (but still resize)
    if (file.type === "image/png" && hasTransparency(ctx, width, height)) {
      const pngBlob = await canvasToBlob(canvas, "image/png", 1);
      if (pngBlob) {
        return { blob: pngBlob, type: "image/png" };
      }
    }

    // Only use optimized version if it's actually smaller
    if (blob.size >= file.size && width === img.width && height === img.height) {
      return { blob: file, type: file.type };
    }

    const savedPct = Math.round((1 - blob.size / file.size) * 100);
    return { blob, type: targetType };
  } catch (err) {
    console.warn("Image optimization failed, uploading original:", err);
    return { blob: file, type: file.type };
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob),
      type,
      quality
    );
  });
}

function hasTransparency(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    // Sample a few pixels instead of checking all (performance)
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const step = Math.max(1, Math.floor(data.length / (4 * 1000))); // Check ~1000 pixels
    for (let i = 3; i < data.length; i += 4 * step) {
      if (data[i] < 250) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

// ── Public API ───────────────────────────────────────────────

export interface UploadResult {
  id: string;
  url: string;
  filename: string;
  type: string;
  path: string;
}

/**
 * Upload a single file. When Cloudinary is configured and enabled, uploads there.
 * Falls back to Supabase Storage otherwise.
 * Automatically optimizes images before upload.
 */
export async function uploadFile(file: File): Promise<UploadResult> {
  // Optimize first (shared path for both backends)
  const { blob, type: outputType } = await optimizeImage(file);
  const optimizedFile = new File([blob], file.name, { type: outputType });

  // ── Cloudinary path ─────────────────────────────────────────────
  if (isCloudinaryConfigured()) {
    const config = getCloudinaryConfig()!;
    const result = await uploadToCloudinary(optimizedFile, config);
    return {
      id: result.publicId,
      url: result.url,
      filename: file.name,
      type: outputType,
      path: result.publicId,
    };
  }

  // ── Supabase Storage fallback ────────────────────────────────────
  await ensureBucket();
  const filePath = generateFilePath(file.name, outputType);

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, blob, {
      cacheControl: "31536000",
      upsert: false,
      contentType: outputType,
    });

  if (error) {
    console.error("Storage upload error:", error);
    throw new Error(`Upload failed: ${error.message}`);
  }

  const url = getPublicUrl(data.path);
  return {
    id: data.path,
    url,
    filename: file.name,
    type: outputType,
    path: data.path,
  };
}

/**
 * Upload multiple files directly to Supabase Storage
 */
export async function uploadFiles(files: File[]): Promise<UploadResult[]> {
  const results: UploadResult[] = [];

  for (const file of files) {
    const result = await uploadFile(file);
    results.push(result);
  }

  return results;
}

/**
 * Delete a file from Supabase Storage by its path
 */
export async function deleteFile(filePath: string): Promise<void> {
  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([filePath]);

  if (error) {
    console.error("Storage delete error:", error);
    throw new Error(`Delete failed: ${error.message}`);
  }
}