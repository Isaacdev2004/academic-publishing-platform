import { supabase } from '../lib/supabase';

export interface ContactSettings {
  institutionName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phoneMain: string;
  phoneTollFree: string;
  phoneFax: string;
  emailGeneral: string;
  emailSubmissions: string;
  emailPartnerships: string;
  emailSupport: string;
  officeHours: string;
  mapEmbedUrl: string;
  logoUrl?: string;
}

const defaultContactSettings: ContactSettings = {
  institutionName: 'PRAGMASAM GLOBAL Publishing',
  addressLine1: '123 Academic Avenue',
  addressLine2: 'Suite 500',
  city: 'Lagos',
  state: 'LA',
  postalCode: '100001',
  country: 'Nigeria',
  phoneMain: '+234 (0) 801 234 5678',
  phoneTollFree: '',
  phoneFax: '',
  emailGeneral: 'info@pragmasamglobal.org',
  emailSubmissions: 'submit@pragmasamglobal.org',
  emailPartnerships: 'partners@pragmasamglobal.org',
  emailSupport: 'support@pragmasamglobal.org',
  officeHours: 'Monday - Friday: 9:00 AM - 5:00 PM (WAT)',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3964.5!2d3.3792!3d6.5244!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNsKwMzEnMjcuOCJOIDPCsDIyJzQ1LjEiRQ!5e0!3m2!1sen!2sng!4v1',
};

export async function fetchContactSettings(): Promise<ContactSettings> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'contact')
    .maybeSingle();

  if (error) throw error;
  return { ...defaultContactSettings, ...(data?.value as Partial<ContactSettings> | undefined) };
}

export async function updateContactSettings(settings: ContactSettings) {
  const { error } = await supabase.from('site_settings').upsert({
    key: 'contact',
    value: settings,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function subscribeNewsletter(email: string) {
  const { error } = await supabase.from('newsletter_subscriptions').insert({ email });
  if (error) {
    if (error.code === '23505') return;
    throw error;
  }
}

export async function fetchNewsletterSubscriptions() {
  const { data, error } = await supabase
    .from('newsletter_subscriptions')
    .select('*')
    .order('subscribed_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
