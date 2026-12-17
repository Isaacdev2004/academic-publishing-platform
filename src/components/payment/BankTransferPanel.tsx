import React, { useState } from 'react';
import { Building2, Upload, AlertCircle, Clock, CheckCircle } from 'lucide-react';
import { PaymentSettings } from '../../services/paymentSettingsService';
import { PaymentReceipt } from '../../services/paymentReceiptService';
import { formatNaira } from '../../utils/currency';

interface BankTransferPanelProps {
  settings: PaymentSettings;
  amount: number;
  referenceLabel: string;
  referenceValue: string;
  existingReceipt?: PaymentReceipt | null;
  onSubmitReceipt: (file: File, transferReference: string) => Promise<void>;
  disabled?: boolean;
}

const BankTransferPanel: React.FC<BankTransferPanelProps> = ({
  settings,
  amount,
  referenceLabel,
  referenceValue,
  existingReceipt,
  onSubmitReceipt,
  disabled,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [transferRef, setTransferRef] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async () => {
    if (!file) {
      setError('Please choose your payment receipt (image or PDF).');
      return;
    }
    setIsUploading(true);
    setError('');
    try {
      await onSubmitReceipt(file, transferRef.trim());
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload receipt');
    } finally {
      setIsUploading(false);
    }
  };

  if (existingReceipt?.status === 'approved') {
    return (
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
        <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-green-900">Payment verified</p>
          <p className="text-sm text-green-800">Your receipt was approved. You now have access.</p>
        </div>
      </div>
    );
  }

  if (existingReceipt?.status === 'pending') {
    return (
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-amber-900">Receipt submitted — awaiting admin approval</p>
          <p className="text-sm text-amber-800 mt-1">
            We will verify your transfer of {formatNaira(amount)} and notify you once approved (usually within 1–2 business days).
          </p>
        </div>
      </div>
    );
  }

  if (existingReceipt?.status === 'rejected') {
    return (
      <div className="space-y-4">
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          Your previous receipt was not approved
          {existingReceipt.adminNotes ? `: ${existingReceipt.adminNotes}` : '.'} Please transfer again and upload a new receipt below.
        </div>
        {renderForm()}
      </div>
    );
  }

  return renderForm();

  function renderForm() {
    return (
      <div className="space-y-4 border border-[#1A3A5C]/15 rounded-lg p-5 bg-[#F9F8F6]">
        <div className="flex items-center gap-2 text-[#1A3A5C] font-semibold">
          <Building2 className="w-5 h-5" />
          Bank transfer details
        </div>
        <p className="text-sm text-gray-600">{settings.paymentInstructions}</p>
        <dl className="grid sm:grid-cols-2 gap-3 text-sm bg-white rounded-lg p-4 border">
          <div>
            <dt className="text-gray-500">Account name</dt>
            <dd className="font-semibold text-[#1A3A5C]">{settings.bankAccountName}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Bank</dt>
            <dd className="font-semibold text-[#1A3A5C]">{settings.bankName}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Account number</dt>
            <dd className="font-mono text-lg font-bold text-[#C8922A]">{settings.bankAccountNumber}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Amount to pay</dt>
            <dd className="font-bold text-[#1A3A5C]">{formatNaira(amount)}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-gray-500">{referenceLabel}</dt>
            <dd className="font-mono text-xs text-[#1A3A5C] break-all">{referenceValue}</dd>
          </div>
        </dl>

        {error && (
          <div className="flex items-center gap-2 text-red-700 text-sm">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Bank transfer reference (optional)
          </label>
          <input
            type="text"
            value={transferRef}
            onChange={(e) => setTransferRef(e.target.value)}
            placeholder="e.g. transaction ID from your bank app"
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#C8922A]/40 outline-none"
            disabled={disabled || isUploading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Upload payment receipt</label>
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-sm"
            disabled={disabled || isUploading}
          />
        </div>

        <button
          type="button"
          onClick={handleUpload}
          disabled={disabled || isUploading || !file}
          className="w-full py-3 bg-[#1A3A5C] text-white font-semibold rounded-lg hover:bg-[#152C47] disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Upload className="w-4 h-4" />
          {isUploading ? 'Uploading...' : 'Submit receipt for verification'}
        </button>
      </div>
    );
  }
};

export default BankTransferPanel;