export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  apiKey?: string;
  apiSecret?: string;
  enabled: boolean;
}

// Module-level config — set once from context, read anywhere
let _config: CloudinaryConfig | null = null;

export function setCloudinaryConfig(config: CloudinaryConfig) {
  _config = config;
}

export function getCloudinaryConfig(): CloudinaryConfig | null {
  return _config;
}

export function isCloudinaryConfigured(): boolean {
  return !!(_config?.enabled && _config.cloudName && _config.uploadPreset);
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

/**
 * Upload a File or a remote URL to Cloudinary using the unsigned upload preset.
 * Works without an API secret — only needs cloudName + uploadPreset.
 */
export async function uploadToCloudinary(
  file: File | string,
  config: CloudinaryConfig,
): Promise<CloudinaryUploadResult> {
  const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`;
  const formData = new FormData();

  if (typeof file === "string") {
    formData.append("file", file); // Cloudinary fetches from this URL
  } else {
    formData.append("file", file);
  }
  formData.append("upload_preset", config.uploadPreset);

  const resp = await fetch(endpoint, { method: "POST", body: formData });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(
      `Cloudinary upload failed (${resp.status}): ${err?.error?.message ?? resp.statusText}`,
    );
  }

  const data = await resp.json();
  return {
    url: data.secure_url as string,
    publicId: data.public_id as string,
    width: data.width as number,
    height: data.height as number,
    format: data.format as string,
    bytes: data.bytes as number,
  };
}

/**
 * Build an optimised Cloudinary delivery URL with auto format/quality.
 * publicId can be just the id or the full path segment after /upload/.
 */
export function cloudinaryUrl(
  publicId: string,
  opts: {
    width?: number;
    height?: number;
    quality?: string | number;
    format?: string;
    crop?: string;
  } = {},
): string {
  const cloudName = _config?.cloudName ?? "driv1havv";
  const { width, height, quality = "auto", format = "auto", crop } = opts;
  const transforms: string[] = [`f_${format}`, `q_${quality}`];
  if (width) transforms.push(`w_${width}`);
  if (height) transforms.push(`h_${height}`);
  if (crop) transforms.push(`c_${crop}`);
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transforms.join(",")}/${publicId}`;
}

export function isCloudinaryUrl(url: string): boolean {
  return url.startsWith("https://res.cloudinary.com/");
}

/**
 * Extract the public_id from a Cloudinary delivery URL.
 * Returns null if the URL is not a Cloudinary URL.
 */
export function extractPublicId(url: string): string | null {
  const match = url.match(/\/image\/upload\/(?:[^/]+\/)*([^?#]+)$/);
  return match ? match[1] : null;
}

/**
 * Replace all Supabase storage URLs in a string with their Cloudinary equivalents
 * based on a pre-built map { supabaseUrl -> cloudinaryUrl }.
 */
export function replaceSupabaseUrls(
  content: string,
  urlMap: Record<string, string>,
): string {
  let result = content;
  for (const [supabaseUrl, cloudinaryUrl] of Object.entries(urlMap)) {
    result = result.split(supabaseUrl).join(cloudinaryUrl);
  }
  return result;
}
