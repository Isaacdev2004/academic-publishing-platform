import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const resendKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('FROM_EMAIL') ?? 'PRAGMASAM GLOBAL <onboarding@resend.dev>';
    const { to, subject, html, type } = await req.json();

    if (!to || !subject || !html) {
      return jsonResponse({ error: 'to, subject, and html are required' }, 400);
    }

    if (!resendKey) {
      console.log('[send-notification] Email skipped (no RESEND_API_KEY):', { to, subject, type });
      return jsonResponse({ sent: false, message: 'Email service not configured' });
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: fromEmail, to: [to], subject, html }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? 'Failed to send email');

    return jsonResponse({ sent: true, id: data.id });
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Notification failed' },
      400
    );
  }
});
