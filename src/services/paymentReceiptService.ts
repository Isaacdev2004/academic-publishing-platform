import { supabase } from '../lib/supabase';

export type PaymentReceiptType = 'book_order' | 'article' | 'manuscript';
export type PaymentReceiptStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentReceipt {
  id: string;
  userId: string;
  paymentType: PaymentReceiptType;
  referenceId: string;
  amount: number;
  currency: string;
  receiptPath: string;
  transferReference?: string;
  status: PaymentReceiptStatus;
  adminNotes?: string;
  createdAt: string;
  reviewedAt?: string;
}

export async function uploadPaymentReceiptFile(userId: string, file: File) {
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `payment-receipts/${userId}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage.from('manuscripts').upload(path, file, {
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  return path;
}

export async function submitPaymentReceipt(payload: {
  userId: string;
  paymentType: PaymentReceiptType;
  referenceId: string;
  amount: number;
  receiptPath: string;
  transferReference?: string;
}) {
  const { data, error } = await supabase
    .from('payment_receipts')
    .insert({
      user_id: payload.userId,
      payment_type: payload.paymentType,
      reference_id: payload.referenceId,
      amount: payload.amount,
      receipt_path: payload.receiptPath,
      transfer_reference: payload.transferReference ?? null,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapReceipt(data as Record<string, unknown>);
}

export async function getPendingReceiptForReference(
  userId: string,
  paymentType: PaymentReceiptType,
  referenceId: string
) {
  const { data, error } = await supabase
    .from('payment_receipts')
    .select('*')
    .eq('user_id', userId)
    .eq('payment_type', paymentType)
    .eq('reference_id', referenceId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? mapReceipt(data as Record<string, unknown>) : null;
}

export async function userHasApprovedArticlePayment(userId: string, articleId: string) {
  const { data, error } = await supabase
    .from('payment_receipts')
    .select('id')
    .eq('user_id', userId)
    .eq('payment_type', 'article')
    .eq('reference_id', articleId)
    .eq('status', 'approved')
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

export async function reviewPaymentReceipt(
  receiptId: string,
  action: 'approve' | 'reject',
  adminNotes?: string
) {
  const { data, error } = await supabase.functions.invoke('review-payment-receipt', {
    body: { receiptId, action, adminNotes },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as { success: boolean; status: string };
}

export async function adminFetchPaymentReceipts(): Promise<PaymentReceipt[]> {
  const { data, error } = await supabase
    .from('payment_receipts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => mapReceipt(row as Record<string, unknown>));
}

export async function getReceiptSignedUrl(receiptPath: string) {
  const { data, error } = await supabase.storage
    .from('manuscripts')
    .createSignedUrl(receiptPath, 3600);
  if (error) throw error;
  return data.signedUrl;
}

function mapReceipt(row: Record<string, unknown>): PaymentReceipt {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    paymentType: row.payment_type as PaymentReceiptType,
    referenceId: row.reference_id as string,
    amount: Number(row.amount),
    currency: (row.currency as string) ?? 'NGN',
    receiptPath: row.receipt_path as string,
    transferReference: (row.transfer_reference as string) ?? undefined,
    status: row.status as PaymentReceiptStatus,
    adminNotes: (row.admin_notes as string) ?? undefined,
    createdAt: row.created_at as string,
    reviewedAt: (row.reviewed_at as string) ?? undefined,
  };
}