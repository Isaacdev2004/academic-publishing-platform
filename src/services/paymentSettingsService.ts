import { supabase } from '../lib/supabase';

export interface PaymentSettings {
  bankAccountName: string;
  bankAccountNumber: string;
  bankName: string;
  paymentInstructions: string;
  manuscriptProcessingFee: number;
  enablePaystack: boolean;
}

export const defaultPaymentSettings: PaymentSettings = {
  bankAccountName: 'PRAGMASAM GLOBAL LTD',
  bankAccountNumber: '1312792542',
  bankName: 'Zenith Bank',
  paymentInstructions:
    'Transfer the exact amount to the account below. Use your email or order reference as the transfer narration. Upload your bank receipt or screenshot after payment.',
  manuscriptProcessingFee: 0,
  enablePaystack: false,
};

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', 'payment')
    .maybeSingle();

  if (error) throw error;
  const stored = data?.value as Partial<PaymentSettings> | undefined;
  return { ...defaultPaymentSettings, ...stored };
}

export async function updatePaymentSettings(settings: PaymentSettings) {
  const { error } = await supabase.from('site_settings').upsert({
    key: 'payment',
    value: settings,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}