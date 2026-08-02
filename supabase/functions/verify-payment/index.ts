import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

async function completeOrder(
  service: ReturnType<typeof createClient>,
  orderId: string,
  reference: string,
  provider: string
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

  return { orderId, status: 'delivered', provider };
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

    const { reference, mode, sessionId } = (await req.json()) as {
      reference: string;
      mode?: string;
      sessionId?: string;
    };

    if (!reference) return jsonResponse({ error: 'Reference required' }, 400);

    const { data: payment } = await service
      .from('payment_transactions')
      .select('*, orders(user_id, status)')
      .eq('provider_reference', reference)
      .single();

    if (!payment) return jsonResponse({ error: 'Payment not found' }, 404);

    const order = payment.orders as { user_id: string; status: string };
    if (order.user_id !== user.id) return jsonResponse({ error: 'Forbidden' }, 403);

    if (payment.status === 'success' || order.status === 'delivered') {
      return jsonResponse({ orderId: payment.order_id, status: 'delivered', alreadyPaid: true });
    }

    const provider = mode ?? payment.provider;

    if (provider === 'demo') {
      const result = await completeOrder(service, payment.order_id, reference, 'demo');
      return jsonResponse(result);
    }

    if (provider === 'paystack') {
      const paystackKey = Deno.env.get('PAYSTACK_SECRET_KEY');
      if (!paystackKey) {
        const result = await completeOrder(service, payment.order_id, reference, 'demo');
        return jsonResponse(result);
      }

      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${reference}`,
        { headers: { Authorization: `Bearer ${paystackKey}` } }
      );
      const verifyData = await verifyRes.json();
      if (!verifyData.status || verifyData.data.status !== 'success') {
        await service.from('payment_transactions').update({ status: 'failed' }).eq('provider_reference', reference);
        return jsonResponse({ error: 'Payment verification failed' }, 400);
      }

      const result = await completeOrder(service, payment.order_id, reference, 'paystack');
      return jsonResponse(result);
    }

    if (provider === 'stripe') {
      const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
      if (!stripeKey || !sessionId) {
        const result = await completeOrder(service, payment.order_id, reference, 'demo');
        return jsonResponse(result);
      }

      const sessionRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const session = await sessionRes.json();
      if (session.payment_status !== 'paid') {
        return jsonResponse({ error: 'Payment not completed' }, 400);
      }

      const result = await completeOrder(service, payment.order_id, reference, 'stripe');
      return jsonResponse(result);
    }

    return jsonResponse({ error: 'Unknown payment provider' }, 400);
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Verification failed' },
      400
    );
  }
});
