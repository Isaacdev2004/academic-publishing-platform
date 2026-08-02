import { supabase } from '../lib/supabase';

export async function sendNotification(payload: {
  to: string;
  subject: string;
  html: string;
  type: string;
}) {
  const { data, error } = await supabase.functions.invoke('send-notification', { body: payload });
  if (error) throw error;
  return data;
}

export async function notifyContactSubmission(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  try {
    await sendNotification({
      to: 'support@pragmasamglobal.org',
      subject: `[Contact] ${payload.subject}`,
      html: `<p><strong>From:</strong> ${payload.name} (${payload.email})</p><p>${payload.message}</p>`,
      type: 'contact',
    });
  } catch {
    // Non-blocking if email is not configured
  }
}

export async function notifyManuscriptSubmission(payload: {
  title: string;
  email: string;
  authors: string;
}) {
  try {
    await sendNotification({
      to: payload.email,
      subject: 'Manuscript Received - PRAGMASAM GLOBAL',
      html: `<p>Thank you for submitting <strong>${payload.title}</strong>.</p><p>Our editorial team will review your manuscript and contact you within 2-4 weeks.</p>`,
      type: 'manuscript',
    });
  } catch {
    // Non-blocking
  }
}

export async function notifyOrderComplete(payload: { email: string; orderId: string; amount: number }) {
  try {
    await sendNotification({
      to: payload.email,
      subject: `Order Confirmed - ${payload.orderId}`,
      html: `<p>Your order <strong>${payload.orderId}</strong> for $${payload.amount.toFixed(2)} has been confirmed.</p><p>You can download your books from your dashboard.</p>`,
      type: 'order',
    });
  } catch {
    // Non-blocking
  }
}

export async function requestPasswordReset(email: string) {
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw error;
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}
