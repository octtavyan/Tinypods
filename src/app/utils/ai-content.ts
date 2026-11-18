import { API_URL } from "./api-url";
import { supabase } from "./supabase/client";
import { publicAnonKey } from "./supabase/info";

async function authHeader(): Promise<Record<string, string>> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return { Authorization: `Bearer ${session?.access_token || publicAnonKey}` };
  } catch {
    return { Authorization: `Bearer ${publicAnonKey}` };
  }
}

/** Whether the ANTHROPIC_API_KEY secret is configured on the server. */
export async function aiStatus(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/ai/status`, { headers: await authHeader() });
    if (!res.ok) return false;
    const data = await res.json();
    return !!data.hasKey;
  } catch {
    return false;
  }
}

/** Translate an object's string values (structure preserved) between EN/RO. */
export async function aiTranslate<T = any>(content: T, targetLang: "ro" | "en" = "ro"): Promise<T> {
  const res = await fetch(`${API_URL}/ai/translate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeader()) },
    body: JSON.stringify({ content, targetLang }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Translate failed (${res.status})`);
  return data.translated as T;
}

/** Generate English text for a single content field, given some context. */
export async function aiGenerateField(input: {
  label: string;
  context?: string;
  current?: string;
  multiline?: boolean;
}): Promise<string> {
  const res = await fetch(`${API_URL}/ai/generate-field`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeader()) },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Generate failed (${res.status})`);
  return (data.text as string) || "";
}

/** Translate a single string to the target language (defaults to Romanian). */
export async function aiTranslateText(text: string, targetLang: "ro" | "en" = "ro"): Promise<string> {
  if (!text?.trim()) return "";
  const out = await aiTranslate({ v: text }, targetLang);
  return (out as any)?.v || "";
}

export interface GeneratedModel {
  card: { size: string; dimensions: string; descriptionEn: string; descriptionRo: string };
  en: Record<string, any>;
  ro: Record<string, any>;
}

/** Generate a full model content set styled after existing models. */
export async function aiGenerateModel(input: {
  name: string;
  brief?: string;
  size?: string;
  dimensions?: string;
  references: any[];
}): Promise<GeneratedModel> {
  const res = await fetch(`${API_URL}/ai/generate-model`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeader()) },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Generate failed (${res.status})`);
  return data.result as GeneratedModel;
}
