import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { projectId, publicAnonKey } from "./info";

// Global singleton instance stored in window to prevent multiple instances
declare global {
  interface Window {
    __supabaseClient?: SupabaseClient;
  }
}

function getSupabaseClient(): SupabaseClient {
  // Check if instance already exists in window
  if (typeof window !== 'undefined' && window.__supabaseClient) {
    return window.__supabaseClient;
  }

  // Create new instance
  const client = createClient(
    `https://${projectId}.supabase.co`,
    publicAnonKey,
    {
      auth: {
        persistSession: true,
        storageKey: 'sb-dxmhvjyiuidbtwamsuqv-auth-token',
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      }
    }
  );

  // Store in window if available
  if (typeof window !== 'undefined') {
    window.__supabaseClient = client;
  }

  return client;
}

// Export the singleton instance
export const supabase = getSupabaseClient();