/**
 * Full site backup & restore utilities
 * Exports/imports ALL data from the kv_store_c6f59878 table
 */
import { supabase } from "./supabase/client";

const TABLE = "kv_store_c6f59878";

export interface BackupData {
  version: string;
  exportedAt: string;
  projectRef: string;
  totalKeys: number;
  entries: { key: string; value: any }[];
}

/**
 * Export all KV store data as a downloadable JSON backup
 */
export async function exportFullBackup(): Promise<BackupData | null> {
  // Fetch ALL rows from the KV table (paginated if needed)
  let allRows: { key: string; value: any }[] = [];
  let from = 0;
  const pageSize = 1000;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from(TABLE)
      .select("key, value")
      .order("key", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      console.error("[Backup] Export error:", error.message);
      return null;
    }

    if (data && data.length > 0) {
      allRows = [...allRows, ...data];
      from += pageSize;
      hasMore = data.length === pageSize;
    } else {
      hasMore = false;
    }
  }

  const backup: BackupData = {
    version: "1.0",
    exportedAt: new Date().toISOString(),
    projectRef: "dxmhvjyiuidbtwamsuqv",
    totalKeys: allRows.length,
    entries: allRows,
  };

  return backup;
}

/**
 * Download a backup as a JSON file
 */
export function downloadBackup(backup: BackupData): void {
  const dateStr = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const filename = `tinypods-backup-${dateStr}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Validate a backup file structure
 */
export function validateBackup(data: any): data is BackupData {
  return (
    data &&
    typeof data === "object" &&
    data.version === "1.0" &&
    typeof data.exportedAt === "string" &&
    Array.isArray(data.entries) &&
    data.entries.every(
      (e: any) => typeof e.key === "string" && e.value !== undefined
    )
  );
}

/**
 * Import a backup, upserting all KV pairs
 * Returns { success: number; failed: number }
 */
export async function importBackup(
  backup: BackupData
): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  // Process in batches of 50 to avoid overwhelming Supabase
  const batchSize = 50;
  for (let i = 0; i < backup.entries.length; i += batchSize) {
    const batch = backup.entries.slice(i, i + batchSize);

    const { error } = await supabase
      .from(TABLE)
      .upsert(
        batch.map((e) => ({ key: e.key, value: e.value })),
        { onConflict: "key" }
      );

    if (error) {
      console.error(`[Backup] Import batch error at offset ${i}:`, error.message);
      failed += batch.length;
    } else {
      success += batch.length;
    }
  }

  return { success, failed };
}

/**
 * Get the current hero image URL from the CMS data
 * Useful for admin to see which URL to hardcode
 */
export async function getCurrentHeroImageUrl(): Promise<string | null> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("value")
    .eq("key", "section:landing-page:hero-section")
    .maybeSingle();

  if (error || !data?.value) return null;

  const section = data.value;
  // Check content_en first (primary), then content
  const content = section.content_en || section.content;
  if (!content?.media || !Array.isArray(content.media)) return null;

  const firstImage = content.media.find(
    (m: any) => m.url && (m.type?.startsWith("image/") || m.url.includes("supabase.co/storage"))
  );

  return firstImage?.url || null;
}
