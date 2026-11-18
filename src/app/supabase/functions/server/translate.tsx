// Translation utility using LibreTranslate (requires API key from https://portal.libretranslate.com)
// Get a free API key at: https://portal.libretranslate.com

// Simple delay function for rate limiting
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Rate limiting: track last request time
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1000; // 1 second between requests

export async function translateText(text: string, targetLang: 'ro' | 'en' = 'ro'): Promise<string> {
  if (!text || text.trim() === '') {
    return text;
  }

  // Check if API key is available
  const apiKey = Deno.env.get('LIBRETRANSLATE_API_KEY');
  if (!apiKey) {
    return text; // Return original text without attempting translation
  }

  try {
    // Rate limiting: wait if needed
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
      await delay(MIN_REQUEST_INTERVAL - timeSinceLastRequest);
    }
    lastRequestTime = Date.now();

    // Using LibreTranslate with API key
    let retries = 3;
    let lastError;
    
    while (retries > 0) {
      try {
        const response = await fetch('https://libretranslate.com/translate', {
          method: 'POST',
          body: JSON.stringify({
            q: text,
            source: 'en',
            target: targetLang,
            format: 'text',
            api_key: apiKey
          }),
          headers: { 'Content-Type': 'application/json' }
        });

        if (response.status === 429) {
          // Rate limited, wait longer and retry
          await delay(3000); // Wait 3 seconds
          retries--;
          continue;
        }

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Translation API error:', response.status, errorText);
          lastError = new Error(`Translation API error: ${response.status}`);
          retries--;
          await delay(1000);
          continue;
        }

        const data = await response.json();
        return data.translatedText || text;
      } catch (error) {
        console.error('Translation request error:', error);
        lastError = error;
        retries--;
        if (retries > 0) {
          await delay(1000);
        }
      }
    }
    
    // All retries failed, return original text
    return text;
  } catch (error) {
    console.error('Translation error:', error);
    return text; // Return original text if translation fails
  }
}

export async function translateObject(obj: any, targetLang: 'ro' | 'en' = 'ro'): Promise<any> {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  // Check if API key is available
  const apiKey = Deno.env.get('LIBRETRANSLATE_API_KEY');
  if (!apiKey) {
    return obj; // Return original object without translation
  }

  if (Array.isArray(obj)) {
    const results = [];
    for (const item of obj) {
      results.push(await translateObject(item, targetLang));
      await delay(100); // Small delay between array items
    }
    return results;
  }

  const translated: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string' && value.trim() !== '') {
      // Skip URLs, email addresses, and already translated fields
      if (key.includes('url') || key.includes('Url') || key.includes('link') || 
          key.includes('email') || key.includes('phone') || key.includes('_ro') ||
          value.startsWith('http') || value.startsWith('mailto') || value.startsWith('tel') ||
          value.startsWith('#') || value.startsWith('/')) {
        translated[key] = value;
      } else {
        translated[key] = await translateText(value, targetLang);
        await delay(200); // Delay between field translations to avoid rate limits
      }
    } else if (typeof value === 'object' && value !== null) {
      translated[key] = await translateObject(value, targetLang);
    } else {
      translated[key] = value;
    }
  }
  return translated;
}
