import React, { useEffect, useMemo, useState } from 'react';
import { Check, X, Eye, Search } from 'lucide-react';
import {
  adminFetchPaymentReceipts,
  getReceiptSignedUrl,
  reviewPaymentReceipt,
  PaymentReceipt,
} from '../../services/paymentReceiptService';
import LoadingSpinner from '../../components/LoadingSpinner';
import { AdminAlert, AdminModal, inputClassName, labelClassName } from '../../components/admin/AdminUi';
import { formatNaira } from '../../utils/currency';

const typeLabels: Record<PaymentReceipt['paymentType'], string> = {
  book_order: 'Book order',
  article: 'Journal article',
  manuscript: 'Manuscript fee',
};

const AdminPaymentReceiptsPage: React.FC = () => {
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [viewing, setViewing] = useState<PaymentReceipt | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setReceipts(await adminFetchPaymentReceipts());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load receipts');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return receipts.filter((r) => {
      const matchStatus = filter === 'all' || r.status === filter;
      const matchQuery =
        !q ||
        r.referenceId.toLowerCase().includes(q) ||
        r.userId.toLowerCase().includes(q) ||
        r.paymentType.includes(q);
      return matchStatus && matchQuery;
    });
  }, [receipts, filter, search]);

  const openReceipt = async (receipt: PaymentReceipt) => {
    setViewing(receipt);
    setAdminNotes(receipt.adminNotes ?? '');
    setReceiptPreviewUrl('');
    try {
      setReceiptPreviewUrl(await getReceiptSignedUrl(receipt.receiptPath));
    } catch {
      setReceiptPreviewUrl('');
    }
  };

  const handleReview = async (action: 'approve' | 'reject') => {
    if (!viewing) return;
    setIsSaving(true);
    setError('');
    try {
      await reviewPaymentReceipt(viewing.id, action, adminNotes || undefined);
      setSuccessMessage(action === 'approve' ? 'Receipt approved.' : 'Receipt rejected.');
      setTimeout(() => setSuccessMessage(''), 3000);
      setViewing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading payment receipts..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Payment receipts</h2>
        <p className="text-gray-600 text-sm">
          Review bank transfer receipts for books, journal articles, and manuscript fees.
        </p>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search reference, user ID, type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputClassName} pl-10`}
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          className={inputClassName}
        >
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="all">All</option>
        </select>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F9F8F6] border-b">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Type</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Reference</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Amount</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Status</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Submitted</th>
              <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length > 0 ? (
              filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[#F9F8F6]/50">
                  <td className="px-4 py-3">{typeLabels[r.paymentType]}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.referenceId}</td>
                  <td className="px-4 py-3 font-medium">{formatNaira(r.amount)}</td>
                  <td className="px-4 py-3 capitalize">{r.status}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(r.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openReceipt(r)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border rounded hover:bg-gray-50"
                    >
                      <Eye className="w-4 h-4" />
                      Review
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                  No receipts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {viewing && (
        <AdminModal title="Review payment receipt" onClose={() => setViewing(null)} wide>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <dl className="grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-gray-500">Payment type</dt>
                <dd className="font-medium">{typeLabels[viewing.paymentType]}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Amount</dt>
                <dd className="font-medium">{formatNaira(viewing.amount)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Reference ID</dt>
                <dd className="font-mono text-xs break-all">{viewing.referenceId}</dd>
              </div>
              <div>
                <dt className="text-gray-500">User ID</dt>
                <dd className="font-mono text-xs break-all">{viewing.userId}</dd>
              </div>
              {viewing.transferReference && (
                <div className="sm:col-span-2">
                  <dt className="text-gray-500">Transfer reference from user</dt>
                  <dd className="font-medium">{viewing.transferReference}</dd>
                </div>
              )}
            </dl>

            {receiptPreviewUrl && (
              <div>
                <p className="text-sm font-semibold text-[#1A3A5C] mb-2">Receipt</p>
                {receiptPreviewUrl.toLowerCase().includes('.pdf') ? (
                  <a
                    href={receiptPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#C8922A] underline text-sm"
                  >
                    Open receipt PDF
                  </a>
                ) : (
                  <img
                    src={receiptPreviewUrl}
                    alt="Payment receipt"
                    className="max-h-80 rounded border mx-auto"
                  />
                )}
              </div>
            )}

            <div>
              <label className={labelClassName}>Admin notes (optional)</label>
              <textarea
                className={`${inputClassName} min-h-[80px]`}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Reason if rejecting, or internal note"
              />
            </div>

            {viewing.status === 'pending' && (
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleReview('approve')}
                  className="flex-1 py-2.5 bg-green-700 text-white rounded-lg hover:bg-green-800 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Approve
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleReview('reject')}
                  className="flex-1 py-2.5 bg-red-700 text-white rounded-lg hover:bg-red-800 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Reject
                </button>
              </div>
            )}
          </div>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminPaymentReceiptsPage;