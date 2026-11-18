import { projectId, publicAnonKey } from "./supabase/info";
import { API_URL } from "./api-url";

export async function translateText(text: string, targetLang: 'ro' | 'en' = 'ro'): Promise<string> {
  if (!text || text.trim() === '') {
    return text;
  }

  try {
    const response = await fetch(`${API_URL}/translate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, targetLang }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.warn('Translation API returned error:', response.status, errorData);
      return text; // Return original text on error
    }

    const data = await response.json();
    return data.translated || text;
  } catch (error) {
    console.warn('Translation request failed:', error);
    return text; // Return original text on error
  }
}

export async function translateObject(content: any, targetLang: 'ro' | 'en' = 'ro'): Promise<any> {
  if (!content || typeof content !== 'object') {
    return content;
  }

  try {
    const response = await fetch(`${API_URL}/translate-object`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content, targetLang }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.warn('Translation API returned error:', response.status, errorData);
      return content; // Return original content on error
    }

    const data = await response.json();
    return data.translated || content;
  } catch (error) {
    console.warn('Translation request failed:', error);
    return content; // Return original content on error
  }
}