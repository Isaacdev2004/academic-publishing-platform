import { supabase } from '../lib/supabase';

export type PaymentMethod = 'paystack' | 'stripe' | 'demo' | 'bank_transfer';

export interface CheckoutItem {
  bookId: string;
  quantity: number;
}

export interface CheckoutResult {
  mode: 'demo' | 'paystack' | 'stripe' | 'bank_transfer';
  orderId: string;
  reference: string;
  amount: number;
  message?: string;
  publicKey?: string;
  authorizationUrl?: string;
  checkoutUrl?: string;
}

async function invokeFunction<T>(name: string, body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export async function createCheckout(
  items: CheckoutItem[],
  paymentMethod: PaymentMethod
): Promise<CheckoutResult> {
  return invokeFunction<CheckoutResult>('create-checkout', { items, paymentMethod });
}

export async function verifyPayment(
  reference: string,
  mode?: PaymentMethod,
  sessionId?: string
) {
  return invokeFunction<{ orderId: string; status: string; alreadyPaid?: boolean }>(
    'verify-payment',
    { reference, mode, sessionId }
  );
}

export function isPaystackConfigured() {
  return Boolean(import.meta.env.VITE_PAYSTACK_PUBLIC_KEY);
}

export function isStripeConfigured() {
  return Boolean(import.meta.env.VITE_STRIPE_PUBLIC_KEY);
}

export function isDemoPaymentMode() {
  return !isPaystackConfigured() && !isStripeConfigured();
}

export function isOnlinePaymentAvailable() {
  return isPaystackConfigured() || isStripeConfigured();
}
