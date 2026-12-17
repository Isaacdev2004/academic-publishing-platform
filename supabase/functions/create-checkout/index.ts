import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

interface CheckoutItem {
  bookId: string;
  quantity: number;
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

    const { items, paymentMethod } = (await req.json()) as {
      items: CheckoutItem[];
      paymentMethod: 'paystack' | 'stripe' | 'demo' | 'bank_transfer';
    };

    if (!items?.length) return jsonResponse({ error: 'Cart is empty' }, 400);

    const bookIds = items.map((i) => i.bookId);
    const { data: books, error: booksError } = await service
      .from('books')
      .select('id, title, price')
      .in('id', bookIds);

    if (booksError) throw booksError;
    if (!books?.length) return jsonResponse({ error: 'Books not found' }, 404);

    let totalAmount = 0;
    const lineItems = items.map((item) => {
      const book = books.find((b) => b.id === item.bookId);
      if (!book) throw new Error(`Book ${item.bookId} not found`);
      const lineTotal = Number(book.price) * item.quantity;
      totalAmount += lineTotal;
      return { ...item, unitPrice: Number(book.price), title: book.title };
    });

    const orderId = `ORD-${Date.now()}`;
    const paystackKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const paystackPublicKey = Deno.env.get('PAYSTACK_PUBLIC_KEY');
    const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:5173';

    let effectiveMethod = paymentMethod;
    if (paymentMethod === 'paystack' && !paystackKey) effectiveMethod = 'bank_transfer';
    if (paymentMethod === 'stripe' && !stripeKey) effectiveMethod = 'bank_transfer';
    if (paymentMethod === 'demo' && !paystackKey && !stripeKey) effectiveMethod = 'bank_transfer';

    const { error: orderError } = await service.from('orders').insert({
      id: orderId,
      user_id: user.id,
      total_amount: totalAmount,
      payment_method: effectiveMethod,
      status: 'pending',
    });
    if (orderError) throw orderError;

    const orderItemsPayload = lineItems.map((item) => ({
      order_id: orderId,
      book_id: item.bookId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
    }));
    const { error: itemsError } = await service.from('order_items').insert(orderItemsPayload);
    if (itemsError) throw itemsError;

    const reference = `${orderId}-${crypto.randomUUID().slice(0, 8)}`;
    await service.from('payment_transactions').insert({
      order_id: orderId,
      provider: effectiveMethod,
      provider_reference: reference,
      amount: totalAmount,
      currency: 'NGN',
      status: 'pending',
    });

    if (effectiveMethod === 'bank_transfer') {
      return jsonResponse({
        mode: 'bank_transfer',
        orderId,
        reference,
        amount: totalAmount,
        message: 'Transfer to the published bank account and upload your receipt on this page.',
      });
    }

    if (effectiveMethod === 'demo') {
      return jsonResponse({
        mode: 'demo',
        orderId,
        reference,
        amount: totalAmount,
        message: 'Payment keys not configured. Demo checkout will complete the order.',
      });
    }

    if (effectiveMethod === 'paystack') {
      const amountInCents = Math.round(totalAmount * 100);
      const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: user.email,
          amount: amountInCents,
          currency: 'USD',
          reference,
          callback_url: `${appUrl}/checkout?reference=${reference}`,
          metadata: { order_id: orderId, user_id: user.id },
        }),
      });
      const initData = await initRes.json();
      if (!initData.status) throw new Error(initData.message ?? 'Paystack initialization failed');

      return jsonResponse({
        mode: 'paystack',
        orderId,
        reference,
        amount: totalAmount,
        publicKey: paystackPublicKey,
        authorizationUrl: initData.data.authorization_url,
        accessCode: initData.data.access_code,
      });
    }

    if (effectiveMethod === 'stripe') {
      const params = new URLSearchParams();
      params.append('mode', 'payment');
      params.append('success_url', `${appUrl}/checkout?reference=${reference}&session_id={CHECKOUT_SESSION_ID}`);
      params.append('cancel_url', `${appUrl}/checkout?cancelled=1`);
      params.append('client_reference_id', orderId);
      params.append('metadata[order_id]', orderId);
      params.append('metadata[reference]', reference);
      lineItems.forEach((item, index) => {
        params.append(`line_items[${index}][price_data][currency]`, 'usd');
        params.append(`line_items[${index}][price_data][product_data][name]`, item.title);
        params.append(`line_items[${index}][price_data][unit_amount]`, String(Math.round(item.unitPrice * 100)));
        params.append(`line_items[${index}][quantity]`, String(item.quantity));
      });

      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      const session = await stripeRes.json();
      if (session.error) throw new Error(session.error.message);

      return jsonResponse({
        mode: 'stripe',
        orderId,
        reference,
        amount: totalAmount,
        checkoutUrl: session.url,
      });
    }

    return jsonResponse({ error: 'Unsupported payment method' }, 400);
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Checkout failed' },
      400
    );
  }
});
