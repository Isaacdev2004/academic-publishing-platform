import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import {
  fetchContactSettings,
  updateContactSettings,
  ContactSettings,
} from '../../services/settingsService';
import {
  defaultPaymentSettings,
  fetchPaymentSettings,
  updatePaymentSettings,
  PaymentSettings,
} from '../../services/paymentSettingsService';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  inputClassName,
  labelClassName,
} from '../../components/admin/AdminUi';
import FileUploadField from '../../components/admin/FileUploadField';

const AdminSettingsPage: React.FC = () => {
  const [form, setForm] = useState<ContactSettings | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentSettings>(defaultPaymentSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadSettings = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [contact, payment] = await Promise.all([fetchContactSettings(), fetchPaymentSettings()]);
      setForm(contact);
      setPaymentForm(payment);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const updateField = (field: keyof ContactSettings, value: string) => {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setIsSaving(true);
    setError('');
    try {
      await updateContactSettings(form);
      setSuccessMessage('Contact settings saved.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading settings..." />;
  if (!form) return <AdminAlert type="error" message={error || 'Settings unavailable.'} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Settings</h2>
        <p className="text-gray-600 text-sm">Edit contact information displayed on the Contact page.</p>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-6 space-y-6">
        <section>
          <h3 className="font-['Playfair_Display'] text-lg font-semibold text-[#1A3A5C] mb-4">Branding</h3>
          <FileUploadField
            label="Site Logo"
            bucket="public-assets"
            folder="branding"
            accept="image/*"
            value={form.logoUrl ?? ''}
            onChange={(url) => updateField('logoUrl', url)}
          />
        </section>

        <section>
          <h3 className="font-['Playfair_Display'] text-lg font-semibold text-[#1A3A5C] mb-4">Institution</h3>
          <div>
            <label className={labelClassName}>Institution Name *</label>
            <input className={inputClassName} required value={form.institutionName} onChange={(e) => updateField('institutionName', e.target.value)} />
          </div>
        </section>

        <section>
          <h3 className="font-['Playfair_Display'] text-lg font-semibold text-[#1A3A5C] mb-4">Address</h3>
          <div className="space-y-4">
            <div>
              <label className={labelClassName}>Address Line 1 *</label>
              <input className={inputClassName} required value={form.addressLine1} onChange={(e) => updateField('addressLine1', e.target.value)} />
            </div>
            <div>
              <label className={labelClassName}>Address Line 2</label>
              <input className={inputClassName} value={form.addressLine2} onChange={(e) => updateField('addressLine2', e.target.value)} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>City *</label>
                <input className={inputClassName} required value={form.city} onChange={(e) => updateField('city', e.target.value)} />
              </div>
              <div>
                <label className={labelClassName}>State *</label>
                <input className={inputClassName} required value={form.state} onChange={(e) => updateField('state', e.target.value)} />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>Postal Code *</label>
                <input className={inputClassName} required value={form.postalCode} onChange={(e) => updateField('postalCode', e.target.value)} />
              </div>
              <div>
                <label className={labelClassName}>Country *</label>
                <input className={inputClassName} required value={form.country} onChange={(e) => updateField('country', e.target.value)} />
              </div>
            </div>
          </div>
        </section>

        <section>
          <h3 className="font-['Playfair_Display'] text-lg font-semibold text-[#1A3A5C] mb-4">Phone</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClassName}>Main Phone *</label>
              <input className={inputClassName} required value={form.phoneMain} onChange={(e) => updateField('phoneMain', e.target.value)} />
            </div>
            <div>
              <label className={labelClassName}>Toll-Free Phone</label>
              <input className={inputClassName} value={form.phoneTollFree} onChange={(e) => updateField('phoneTollFree', e.target.value)} />
            </div>
            <div>
              <label className={labelClassName}>Fax</label>
              <input className={inputClassName} value={form.phoneFax} onChange={(e) => updateField('phoneFax', e.target.value)} />
            </div>
          </div>
        </section>

        <section>
          <h3 className="font-['Playfair_Display'] text-lg font-semibold text-[#1A3A5C] mb-4">Email</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClassName}>General Email *</label>
              <input type="email" className={inputClassName} required value={form.emailGeneral} onChange={(e) => updateField('emailGeneral', e.target.value)} />
            </div>
            <div>
              <label className={labelClassName}>Submissions Email *</label>
              <input type="email" className={inputClassName} required value={form.emailSubmissions} onChange={(e) => updateField('emailSubmissions', e.target.value)} />
            </div>
            <div>
              <label className={labelClassName}>Partnerships Email *</label>
              <input type="email" className={inputClassName} required value={form.emailPartnerships} onChange={(e) => updateField('emailPartnerships', e.target.value)} />
            </div>
            <div>
              <label className={labelClassName}>Support Email *</label>
              <input type="email" className={inputClassName} required value={form.emailSupport} onChange={(e) => updateField('emailSupport', e.target.value)} />
            </div>
          </div>
        </section>

        <section>
          <h3 className="font-['Playfair_Display'] text-lg font-semibold text-[#1A3A5C] mb-4">Other</h3>
          <div className="space-y-4">
            <div>
              <label className={labelClassName}>Office Hours *</label>
              <input className={inputClassName} required value={form.officeHours} onChange={(e) => updateField('officeHours', e.target.value)} />
            </div>
            <div>
              <label className={labelClassName}>Map Embed URL *</label>
              <textarea className={inputClassName} required rows={3} value={form.mapEmbedUrl} onChange={(e) => updateField('mapEmbedUrl', e.target.value)} />
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-2.5 bg-[#C8922A] text-white font-medium rounded-lg hover:bg-[#B07E25] disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setIsSavingPayment(true);
          setError('');
          try {
            await updatePaymentSettings(paymentForm);
            setSuccessMessage('Payment settings saved.');
            setTimeout(() => setSuccessMessage(''), 3000);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save payment settings');
          } finally {
            setIsSavingPayment(false);
          }
        }}
        className="bg-white rounded-lg shadow-sm p-6 space-y-6"
      >
        <section>
          <h3 className="font-['Playfair_Display'] text-lg font-semibold text-[#1A3A5C] mb-4">
            Bank transfer & payments
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Shown when users pay for books, journal articles, or manuscript fees via bank transfer.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClassName}>Account name</label>
              <input
                className={inputClassName}
                required
                value={paymentForm.bankAccountName}
                onChange={(e) => setPaymentForm((p) => ({ ...p, bankAccountName: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelClassName}>Bank name</label>
              <input
                className={inputClassName}
                required
                value={paymentForm.bankName}
                onChange={(e) => setPaymentForm((p) => ({ ...p, bankName: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelClassName}>Account number</label>
              <input
                className={inputClassName}
                required
                value={paymentForm.bankAccountNumber}
                onChange={(e) => setPaymentForm((p) => ({ ...p, bankAccountNumber: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelClassName}>Manuscript processing fee (NGN, 0 = free)</label>
              <input
                type="number"
                min={0}
                className={inputClassName}
                value={paymentForm.manuscriptProcessingFee}
                onChange={(e) =>
                  setPaymentForm((p) => ({ ...p, manuscriptProcessingFee: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClassName}>Payment instructions</label>
              <textarea
                className={inputClassName}
                rows={3}
                value={paymentForm.paymentInstructions}
                onChange={(e) => setPaymentForm((p) => ({ ...p, paymentInstructions: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={paymentForm.enablePaystack}
                  onChange={(e) => setPaymentForm((p) => ({ ...p, enablePaystack: e.target.checked }))}
                />
                Show Paystack card option at checkout (when API keys are configured)
              </label>
            </div>
          </div>
        </section>
        <button
          type="submit"
          disabled={isSavingPayment}
          className="w-full py-2.5 bg-[#1A3A5C] text-white font-medium rounded-lg hover:bg-[#152C47] disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" />
          {isSavingPayment ? 'Saving...' : 'Save payment settings'}
        </button>
      </form>
    </div>
  );
};

export default AdminSettingsPage;
