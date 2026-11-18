/**
 * Thin wrapper over the analytics already installed on the site (Meta Pixel `fbq`).
 * No new tracking platform is added. Events are sent only when the pixel is present.
 */
export function track(event: string, params: Record<string, string | number | boolean> = {}) {
  try {
    const w = window as any;
    if (typeof w.fbq === "function") w.fbq("trackCustom", event, params);
  } catch {
    // never let analytics break the UI
  }
}
