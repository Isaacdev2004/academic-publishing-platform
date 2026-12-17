import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useContent } from '../context/ContentContext';
import { getDownloadUrl } from '../services/storageService';
import { userHasArticleAccess } from '../services/articlePurchaseService';
import { fetchPaymentSettings, PaymentSettings } from '../services/paymentSettingsService';
import {
  getPendingReceiptForReference,
  submitPaymentReceipt,
  uploadPaymentReceiptFile,
  PaymentReceipt,
} from '../services/paymentReceiptService';
import BankTransferPanel from '../components/payment/BankTransferPanel';
import { formatNaira } from '../utils/currency';
import LoadingSpinner from '../components/LoadingSpinner';

const ArticleReaderPage: React.FC = () => {
  const { articleId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { articles, journals, isLoading, error, refresh } = useContent();
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const [hasAccess, setHasAccess] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [articleReceipt, setArticleReceipt] = useState<PaymentReceipt | null>(null);

  const article = articles.find((a) => a.id === articleId);
  const journal = article ? journals.find((j) => j.id === article.journalId) : undefined;

  useEffect(() => {
    fetchPaymentSettings().then(setPaymentSettings).catch(() => setPaymentSettings(null));
  }, []);

  useEffect(() => {
    if (!article || !user) {
      setCheckingAccess(false);
      return;
    }

    const check = async () => {
      if (article.accessType === 'open') {
        setHasAccess(true);
        setCheckingAccess(false);
        return;
      }
      try {
        const access = await userHasArticleAccess(user.id, article.id);
        setHasAccess(access);
        if (!access) {
          setArticleReceipt(await getPendingReceiptForReference(user.id, 'article', article.id));
        }
      } catch {
        setHasAccess(false);
      } finally {
        setCheckingAccess(false);
      }
    };
    check();
  }, [article, user]);

  useEffect(() => {
    if (!article || !hasAccess) return;

    getDownloadUrl('article-files', article.pdfUrl, { resourceType: 'article' })
      .then(setPdfUrl)
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Unable to load article'));
  }, [article, hasAccess]);

  if (isLoading) return <LoadingSpinner message="Loading article..." />;
  if (error || !article) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4">
        <p className="text-red-600">{error || 'Article not found.'}</p>
        <Link to="/journals" className="text-[#C8922A]">Back to journals</Link>
      </div>
    );
  }

  if (!isAuthenticated) {
    navigate('/login', { state: { from: `/articles/${article.id}/read` } });
    return null;
  }

  const handleArticleReceipt = async (file: File, transferReference: string) => {
    if (!user || !article) throw new Error('Not signed in');
    const path = await uploadPaymentReceiptFile(user.id, file);
    const receipt = await submitPaymentReceipt({
      userId: user.id,
      paymentType: 'article',
      referenceId: article.id,
      amount: article.price,
      receiptPath: path,
      transferReference: transferReference || undefined,
    });
    setArticleReceipt(receipt);
    setLoadError('');
    await refresh();
  };

  useEffect(() => {
    if (articleReceipt?.status === 'approved') {
      setHasAccess(true);
    }
  }, [articleReceipt]);

  return (
    <div className="min-h-screen bg-[#F9F8F6]">
      <section className="bg-[#1A3A5C] text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center text-sm text-gray-300 mb-3">
            <Link to="/journals" className="hover:text-white">Journals</Link>
            <ChevronRight className="w-4 h-4 mx-2" />
            {journal && (
              <Link to={`/journals/${journal.id}`} className="hover:text-white">{journal.title}</Link>
            )}
            <ChevronRight className="w-4 h-4 mx-2" />
            <span className="text-white line-clamp-1">{article.title}</span>
          </nav>
          <h1 className="font-['Playfair_Display'] text-2xl md:text-3xl font-bold">{article.title}</h1>
          <p className="text-gray-300 text-sm mt-2">
            {article.accessType === 'open' ? 'Open access — read online' : `Closed access — ${formatNaira(article.price)}`}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {checkingAccess ? (
          <LoadingSpinner message="Checking access..." />
        ) : !hasAccess ? (
          <div className="bg-white rounded-lg shadow-sm p-8 max-w-xl mx-auto">
            <div className="text-center mb-6">
              <Lock className="w-12 h-12 text-[#C8922A] mx-auto mb-4" />
              <h2 className="font-semibold text-[#1A3A5C] text-xl mb-2">Payment required to read</h2>
              <p className="text-gray-600 text-sm">
                Transfer {formatNaira(article.price)} to our bank account and upload your receipt. Access is granted after admin verification.
              </p>
            </div>
            {paymentSettings ? (
              <BankTransferPanel
                settings={paymentSettings}
                amount={article.price}
                referenceLabel="Article reference"
                referenceValue={article.id}
                existingReceipt={articleReceipt}
                onSubmitReceipt={handleArticleReceipt}
              />
            ) : (
              <LoadingSpinner message="Loading payment details..." />
            )}
            {loadError && <p className="text-red-600 text-sm mt-4 text-center">{loadError}</p>}
          </div>
        ) : loadError ? (
          <p className="text-red-600 text-center">{loadError}</p>
        ) : pdfUrl ? (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <iframe
              title={article.title}
              src={pdfUrl}
              className="w-full min-h-[80vh] border-0"
            />
            <p className="p-3 text-xs text-gray-500 text-center">
              In-browser reading only. Downloads are disabled for paid articles.
            </p>
          </div>
        ) : (
          <LoadingSpinner message="Loading reader..." />
        )}
      </div>
    </div>
  );
};

export default ArticleReaderPage;
