// Email sending utility using Resend API

export async function sendEmail(options: {
  to: string;
  subject: string;
  html: string;
  from?: string;
}) {
  let RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  
  if (RESEND_API_KEY) {
    RESEND_API_KEY = RESEND_API_KEY.trim();
  }
  
  if (!RESEND_API_KEY) {
    console.error('[Email] RESEND_API_KEY is not set in Edge Function secrets');
    throw new Error('RESEND_API_KEY environment variable is not set. Add it in Supabase Dashboard > Edge Functions > Secrets.');
  }

  // Resend requires a verified domain for the "from" address.
  // IMPORTANT: the default test domain `onboarding@resend.dev` ONLY delivers to
  // the Resend account owner's own email address — anything else is silently
  // dropped. To reliably deliver leads to Gmail, verify a domain in Resend and
  // set the RESEND_FROM secret (e.g. "Tinypods Leads <leads@tinypods.ro>").
  const from =
    Deno.env.get('RESEND_FROM')?.trim() ||
    options.from ||
    'New Tinypods Lead <onboarding@resend.dev>';

  const requestBody = {
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
  };

  console.log('[Email] Sending to:', options.to, 'Subject:', options.subject);
  console.log('[Email] From:', from);
  console.log('[Email] API Key length:', RESEND_API_KEY.length, 'starts with:', RESEND_API_KEY.substring(0, 5));

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  const responseText = await response.text();

  if (!response.ok) {
    console.error('[Email] Resend API error:', responseText);
    console.error('[Email] Status:', response.status);
    throw new Error(`Failed to send email: ${responseText}`);
  }

  console.log('[Email] Email sent successfully! Response:', responseText);
  return { success: true, data: JSON.parse(responseText) };
}
