import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

async function completeOrder(
  service: ReturnType<typeof createClient>,
  orderId: string,
  reference: string
) {
  await service.from('orders').update({ status: 'paid' }).eq('id', orderId);
  await service
    .from('payment_transactions')
    .update({ status: 'success' })
    .eq('provider_reference', reference);

  const { data: orderItems } = await service
    .from('order_items')
    .select('book_id, books(title)')
    .eq('order_id', orderId);

  const { data: order } = await service.from('orders').select('user_id').eq('id', orderId).single();

  if (order && orderItems) {
    for (const item of orderItems) {
      const bookTitle = (item.books as { title?: string })?.title ?? 'Book purchase';
      await service.from('user_downloads').insert({
        user_id: order.user_id,
        title: bookTitle,
        resource_type: 'book',
        resource_id: item.book_id,
      });
    }
    await service.from('orders').update({ status: 'delivered' }).eq('id', orderId);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const service = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: profile } = await service
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') return jsonResponse({ error: 'Forbidden' }, 403);

    const { receiptId, action, adminNotes } = (await req.json()) as {
      receiptId: string;
      action: 'approve' | 'reject';
      adminNotes?: string;
    };

    if (!receiptId || !action) return jsonResponse({ error: 'Invalid request' }, 400);

    const { data: receipt, error: receiptError } = await service
      .from('payment_receipts')
      .select('*')
      .eq('id', receiptId)
      .single();

    if (receiptError || !receipt) return jsonResponse({ error: 'Receipt not found' }, 404);
    if (receipt.status !== 'pending') {
      return jsonResponse({ error: 'Receipt already reviewed' }, 400);
    }

    const now = new Date().toISOString();

    if (action === 'reject') {
      await service
        .from('payment_receipts')
        .update({
          status: 'rejected',
          admin_notes: adminNotes ?? null,
          reviewed_at: now,
          reviewed_by: user.id,
        })
        .eq('id', receiptId);

      if (receipt.payment_type === 'manuscript') {
        await service
          .from('manuscript_submissions')
          .update({ payment_status: 'rejected' })
          .eq('id', receipt.reference_id);
      }

      return jsonResponse({ success: true, status: 'rejected' });
    }

    if (receipt.payment_type === 'book_order') {
      const { data: txn } = await service
        .from('payment_transactions')
        .select('provider_reference')
        .eq('order_id', receipt.reference_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const reference = txn?.provider_reference ?? receipt.reference_id;
      await completeOrder(service, receipt.reference_id as string, reference);
    }

    if (receipt.payment_type === 'article') {
      const { error: purchaseError } = await service.from('article_purchases').insert({
        user_id: receipt.user_id,
        article_id: receipt.reference_id,
        amount: receipt.amount,
      });
      if (purchaseError && purchaseError.code !== '23505') throw purchaseError;
    }

    if (receipt.payment_type === 'manuscript') {
      await service
        .from('manuscript_submissions')
        .update({ payment_status: 'paid' })
        .eq('id', receipt.reference_id);
    }

    await service
      .from('payment_receipts')
      .update({
        status: 'approved',
        admin_notes: adminNotes ?? null,
        reviewed_at: now,
        reviewed_by: user.id,
      })
      .eq('id', receiptId);

    return jsonResponse({ success: true, status: 'approved' });
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Review failed' },
      400
    );
  }
});