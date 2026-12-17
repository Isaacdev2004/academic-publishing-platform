import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CreditCard, ShoppingBag, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  createCheckout,
  verifyPayment,
  isDemoPaymentMode,
  isOnlinePaymentAvailable,
  isPaystackConfigured,
  isStripeConfigured,
  PaymentMethod,
} from '../services/paymentService';
import { notifyOrderComplete } from '../services/notificationService';
import { fetchPaymentSettings, PaymentSettings } from '../services/paymentSettingsService';
import {
  getPendingReceiptForReference,
  submitPaymentReceipt,
  uploadPaymentReceiptFile,
  PaymentReceipt,
} from '../services/paymentReceiptService';
import BankTransferPanel from '../components/payment/BankTransferPanel';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatNaira } from '../utils/currency';

const CheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { items, clearCart, totalPrice } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [bankOrderId, setBankOrderId] = useState<string | null>(null);
  const [bankReference, setBankReference] = useState<string | null>(null);
  const [bankAmount, setBankAmount] = useState<number | null>(null);
  const [existingReceipt, setExistingReceipt] = useState<PaymentReceipt | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [verifyingReturn, setVerifyingReturn] = useState(false);

  const reference = searchParams.get('reference');
  const sessionId = searchParams.get('session_id');
  const cancelled = searchParams.get('cancelled');

  useEffect(() => {
    fetchPaymentSettings()
      .then((s) => {
        setPaymentSettings(s);
        if (!s.enablePaystack && !isOnlinePaymentAvailable()) {
          setPaymentMethod('bank_transfer');
        }
      })
      .catch(() => setPaymentSettings(null));
  }, []);

  useEffect(() => {
    if (reference && isAuthenticated) {
      setVerifyingReturn(true);
      verifyPayment(reference, undefined, sessionId ?? undefined)
        .then(async (result) => {
          setSuccess(`Order ${result.orderId} completed successfully!`);
          clearCart();
          if (user?.email) {
            await notifyOrderComplete({
              email: user.email,
              orderId: result.orderId,
              amount: totalPrice,
            });
          }
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'Payment verification failed'))
        .finally(() => setVerifyingReturn(false));
    }
  }, [reference, sessionId, isAuthenticated]);

  useEffect(() => {
    if (!user || !bankOrderId) return;
    getPendingReceiptForReference(user.id, 'book_order', bankOrderId)
      .then(setExistingReceipt)
      .catch(() => setExistingReceipt(null));
  }, [user, bankOrderId, success]);

  if (authLoading || verifyingReturn) {
    return <LoadingSpinner message="Processing checkout..." />;
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center px-4">
        <p className="text-gray-600 mb-4">Please sign in to complete your purchase.</p>
        <Link to="/login" className="px-6 py-3 bg-[#C8922A] text-white rounded-lg">Sign In</Link>
      </div>
    );
  }

  if (items.length === 0 && !success && !reference && !bankOrderId) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center px-4">
        <ShoppingBag className="w-12 h-12 text-gray-400 mb-4" />
        <p className="text-gray-600 mb-4">Your cart is empty.</p>
        <Link to="/books" className="px-6 py-3 bg-[#1A3A5C] text-white rounded-lg">Browse Books</Link>
      </div>
    );
  }

  const handleCheckout = async () => {
    setIsProcessing(true);
    setError('');
    try {
      const checkoutItems = items.map((item) => ({
        bookId: item.book.id,
        quantity: item.quantity,
      }));

      let method = paymentMethod;
      if (method === 'paystack' || method === 'stripe') {
        if (!isOnlinePaymentAvailable()) method = 'bank_transfer';
      }
      if (isDemoPaymentMode() && method !== 'bank_transfer') {
        method = 'bank_transfer';
      }

      const result = await createCheckout(checkoutItems, method);

      if (result.mode === 'stripe' && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }

      if (result.mode === 'paystack' && result.authorizationUrl) {
        window.location.href = result.authorizationUrl;
        return;
      }

      if (result.mode === 'bank_transfer') {
        setBankOrderId(result.orderId);
        setBankReference(result.reference);
        setBankAmount(result.amount);
        return;
      }

      await verifyPayment(result.reference, result.mode);
      setSuccess(`Order ${result.orderId} completed successfully!`);
      clearCart();
      if (user?.email) {
        await notifyOrderComplete({
          email: user.email,
          orderId: result.orderId,
          amount: result.amount,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReceiptUpload = async (file: File, transferReference: string) => {
    if (!user || !bankOrderId || bankAmount == null) throw new Error('Order not ready');
    const path = await uploadPaymentReceiptFile(user.id, file);
    const receipt = await submitPaymentReceipt({
      userId: user.id,
      paymentType: 'book_order',
      referenceId: bankOrderId,
      amount: bankAmount,
      receiptPath: path,
      transferReference: transferReference || undefined,
    });
    setExistingReceipt(receipt);
    clearCart();
    setSuccess('Receipt submitted. We will verify your payment and unlock downloads after approval.');
  };

  const showBankStep = Boolean(bankOrderId && paymentSettings);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="font-['Playfair_Display'] text-3xl font-bold text-[#1A3A5C] mb-8">Checkout</h1>

      {cancelled && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg">
          Payment was cancelled. You can try again below.
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-5 h-5" /> {error}
        </div>
      )}

      {success && (
        <div className="mb-6 p-6 bg-green-50 border border-green-200 rounded-lg text-center">
          <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
          <p className="text-green-800 font-medium mb-4">{success}</p>
          <Link to="/dashboard" className="px-6 py-3 bg-[#1A3A5C] text-white rounded-lg inline-block">
            Go to Dashboard
          </Link>
        </div>
      )}

      {showBankStep && paymentSettings && (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-[#1A3A5C] mb-4">Complete bank transfer</h2>
          <BankTransferPanel
            settings={paymentSettings}
            amount={bankAmount ?? totalPrice}
            referenceLabel="Order reference (use in transfer narration)"
            referenceValue={bankReference ?? bankOrderId ?? ''}
            existingReceipt={existingReceipt}
            onSubmitReceipt={handleReceiptUpload}
          />
        </div>
      )}

      {!success && !showBankStep && items.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6 space-y-6">
          <div className="divide-y">
            {items.map((item) => (
              <div key={item.book.id} className="py-4 flex gap-4">
                <img src={item.book.coverImage} alt={item.book.title} className="w-16 h-20 object-cover rounded" />
                <div className="flex-1">
                  <p className="font-medium text-[#1A3A5C]">{item.book.title}</p>
                  <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                </div>
                <p className="font-bold text-[#C8922A]">{formatNaira(item.book.price * item.quantity)}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-between text-lg font-bold text-[#1A3A5C] border-t pt-4">
            <span>Total</span>
            <span>{formatNaira(totalPrice)}</span>
          </div>

          <div className="space-y-3">
            <h3 className="font-semibold text-gray-700 flex items-center gap-2">
              <CreditCard className="w-5 h-5" /> Payment Method
            </h3>
            <label className="flex items-center p-3 border rounded-lg cursor-pointer border-[#C8922A]/50 bg-[#FFF9F0]">
              <input
                type="radio"
                checked={paymentMethod === 'bank_transfer'}
                onChange={() => setPaymentMethod('bank_transfer')}
                className="mr-3"
              />
              Bank transfer + upload receipt (recommended)
            </label>
            {isOnlinePaymentAvailable() && paymentSettings?.enablePaystack && isPaystackConfigured() && (
              <label className="flex items-center p-3 border rounded-lg cursor-pointer">
                <input
                  type="radio"
                  checked={paymentMethod === 'paystack'}
                  onChange={() => setPaymentMethod('paystack')}
                  className="mr-3"
                />
                Paystack (card)
              </label>
            )}
            {isOnlinePaymentAvailable() && isStripeConfigured() && (
              <label className="flex items-center p-3 border rounded-lg cursor-pointer">
                <input
                  type="radio"
                  checked={paymentMethod === 'stripe'}
                  onChange={() => setPaymentMethod('stripe')}
                  className="mr-3"
                />
                Stripe (International)
              </label>
            )}
            {isDemoPaymentMode() && (
              <p className="text-sm text-gray-600 p-3 bg-gray-50 rounded-lg">
                Online card payments are not configured. Use bank transfer and upload your receipt below.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            disabled={isProcessing}
            className="w-full py-3 bg-[#C8922A] text-white font-semibold rounded-lg hover:bg-[#B07E25] disabled:opacity-50"
          >
            {isProcessing
              ? 'Processing...'
              : paymentMethod === 'bank_transfer'
                ? 'Continue to bank transfer'
                : `Pay ${formatNaira(totalPrice)}`}
          </button>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;