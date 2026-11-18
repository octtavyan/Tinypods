import { projectId, publicAnonKey } from "./supabase/info";

/**
 * Central API URL configuration
 * Points to the make-server Edge Function (auto-deployed by Figma Make)
 */
export const API_URL = `https://${projectId}.supabase.co/functions/v1/make-server-c6f59878`;

/**
 * Helper function to get API headers with auth
 */
export function apiHeaders(accessToken?: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken || publicAnonKey}`,
  };
}

/**
 * Helper function to make API calls with proper authentication
 * Automatically includes the anon key for Supabase Edge Function access
 */
export async function apiCall(endpoint: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  
  // Add anon key for public endpoints if no authorization is already set
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${publicAnonKey}`);
  }
  
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });
  
  return response;
}
