/**
 * Direct Supabase client for reading CMS data from kv_store_c6f59878
 * This bypasses the Edge Function entirely - used as a fallback when the
 * Edge Function is unreachable, not deployed, or returning errors.
 * 
 * Reuses the existing singleton Supabase client to avoid duplicate connections.
 */
import { supabase } from "./supabase/client";

const TABLE = "kv_store_c6f59878";

// ── Shared Edge Function status (used by cms-data, PageEditor, etc.) ──
const EDGE_STATUS_KEY = "cms-edge-function-status";
const EDGE_STATUS_TTL = 5 * 60 * 1000; // 5 minutes

let _edgeFunctionAvailable: boolean | null = null; // null = unknown

// Initialise from localStorage on module load
try {
  const stored = localStorage.getItem(EDGE_STATUS_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    if (Date.now() - parsed.timestamp < EDGE_STATUS_TTL) {
      _edgeFunctionAvailable = parsed.available;
    }
  }
} catch { /* ignore */ }

/** Returns true when the Edge Function is *known* to be down. */
export function isEdgeFunctionDown(): boolean {
  return _edgeFunctionAvailable === false;
}

/** Returns true when the Edge Function is *known* to be up. */
export function isEdgeFunctionUp(): boolean {
  return _edgeFunctionAvailable === true;
}

/** Returns true when the Edge Function status is unknown (not yet probed). */
export function isEdgeFunctionUnknown(): boolean {
  return _edgeFunctionAvailable === null;
}

/** Mark the Edge Function as up or down (persists for 5 min). */
export function setEdgeFunctionStatus(available: boolean): void {
  _edgeFunctionAvailable = available;
  try {
    localStorage.setItem(EDGE_STATUS_KEY, JSON.stringify({
      available,
      timestamp: Date.now(),
    }));
  } catch { /* ignore */ }
}

/** Reset the Edge Function status so the next request will probe again. */
export function resetEdgeFunctionStatus(): void {
  _edgeFunctionAvailable = null;
  try {
    localStorage.removeItem(EDGE_STATUS_KEY);
  } catch { /* ignore */ }
}

/**
 * Get a single value by key
 */
export async function kvGet(key: string): Promise<any | null> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("value")
    .eq("key", key)
    .maybeSingle();

  if (error) {
    console.error(`[Direct DB] Error getting key "${key}":`, error.message);
    return null;
  }
  return data?.value ?? null;
}

/**
 * Get all values matching a key prefix
 */
export async function kvGetByPrefix(prefix: string): Promise<{ key: string; value: any }[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("key, value")
    .like("key", `${prefix}%`)
    .order("key", { ascending: true })
    .limit(10000);

  if (error) {
    console.error(`[Direct DB] Error getting prefix "${prefix}":`, error.message);
    return [];
  }
  return data ?? [];
}

/**
 * Set a value (requires appropriate RLS policies for the anon role)
 */
export async function kvSet(key: string, value: any): Promise<boolean> {
  // Use onConflict to ensure upsert works even if 'key' isn't the PK
  const { error } = await supabase
    .from(TABLE)
    .upsert({ key, value }, { onConflict: "key" });

  if (error) {
    console.error(`[Direct DB] Error setting key "${key}":`, error.message, error);
    return false;
  }
  console.log(`[Direct DB] ✅ Saved key "${key}"`);
  return true;
}

/**
 * Get all pages directly from DB
 */
export async function getPagesDirect(): Promise<any[]> {
  const rows = await kvGetByPrefix("page:");
  return rows
    .filter(r => !r.key.includes(":section:") && !r.key.includes("page:order"))
    .map(r => r.value);
}

/**
 * Get a single page directly from DB
 */
export async function getPageDirect(pageId: string): Promise<any | null> {
  return await kvGet(`page:${pageId}`);
}

/**
 * Get all sections for a page directly from DB
 */
export async function getSectionsDirect(pageId: string): Promise<any[]> {
  const rows = await kvGetByPrefix(`section:${pageId}:`);
  return rows.map(r => ({
    ...r.value,
    _key: r.key,
  }));
}

/**
 * Get a single section directly from DB
 */
export async function getSectionDirect(pageId: string, sectionName: string): Promise<any | null> {
  // Convert section name to key format
  const sectionKey = `section:${pageId}:${sectionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  return await kvGet(sectionKey);
}

/**
 * Get content version
 */
export async function getVersionDirect(): Promise<string | null> {
  return await kvGet("content:version");
}

/**
 * Delete a value by key
 */
export async function kvDelete(key: string): Promise<boolean> {
  const { error } = await supabase
    .from(TABLE)
    .delete()
    .eq("key", key);

  if (error) {
    console.error(`[Direct DB] Error deleting key "${key}":`, error.message);
    return false;
  }
  return true;
}