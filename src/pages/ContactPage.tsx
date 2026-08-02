import React, { useEffect, useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitContactMessage } from '../services/userService';
import { fetchContactSettings, ContactSettings } from '../services/settingsService';
import { notifyContactSubmission } from '../services/notificationService';
import LoadingSpinner from '../components/LoadingSpinner';

const ContactPage: React.FC = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<ContactSettings | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchContactSettings().then(setSettings).catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      await submitContactMessage({
        ...formData,
        userId: user?.id,
      });
      await notifyContactSubmission(formData);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  if (!settings) {
    return <LoadingSpinner message="Loading contact information..." />;
  }

  return (
    <div className="min-h-screen">
      <section className="bg-[#1A3A5C] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h1 className="font-['Playfair_Display'] text-4xl font-bold mb-4">Contact Us</h1>
          <p className="text-gray-300 text-lg max-w-2xl">
            Have questions? We would love to hear from you. Reach out to our team.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid lg:grid-cols-3 gap-12">
          <div className="space-y-8">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-start">
                <div className="w-12 h-12 bg-[#C8922A]/20 rounded-lg flex items-center justify-center mr-4">
                  <MapPin className="w-6 h-6 text-[#C8922A]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#1A3A5C] mb-2">Office Address</h3>
                  <p className="text-gray-600 text-sm">
                    {settings.institutionName}<br />
                    {settings.addressLine1}<br />
                    {settings.addressLine2}<br />
                    {settings.city}, {settings.state} {settings.postalCode}<br />
                    {settings.country}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-start">
                <div className="w-12 h-12 bg-[#C8922A]/20 rounded-lg flex items-center justify-center mr-4">
                  <Phone className="w-6 h-6 text-[#C8922A]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#1A3A5C] mb-2">Phone</h3>
                  <p className="text-gray-600 text-sm">
                    Main: {settings.phoneMain}<br />
                    {settings.phoneTollFree && <>Toll-free: {settings.phoneTollFree}<br /></>}
                    {settings.phoneFax && <>Fax: {settings.phoneFax}</>}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-start">
                <div className="w-12 h-12 bg-[#C8922A]/20 rounded-lg flex items-center justify-center mr-4">
                  <Mail className="w-6 h-6 text-[#C8922A]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#1A3A5C] mb-2">Email</h3>
                  <p className="text-gray-600 text-sm">
                    General: {settings.emailGeneral}<br />
                    Submissions: {settings.emailSubmissions}<br />
                    Partnerships: {settings.emailPartnerships}<br />
                    Support: {settings.emailSupport}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-start">
                <div className="w-12 h-12 bg-[#C8922A]/20 rounded-lg flex items-center justify-center mr-4">
                  <Clock className="w-6 h-6 text-[#C8922A]" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#1A3A5C] mb-2">Office Hours</h3>
                  <p className="text-gray-600 text-sm">{settings.officeHours}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm p-8">
              <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C] mb-6">
                Send Us a Message
              </h2>

              {submitted ? (
                <div className="text-center py-12">
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-6" />
                  <h3 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C] mb-4">
                    Message Sent Successfully
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Thank you for reaching out. Our team will respond within 2-3 business days.
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="px-6 py-3 bg-[#1A3A5C] text-white font-semibold rounded hover:bg-[#152C47] transition-colors"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {error && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center text-red-700">
                      <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0" />
                      <span className="text-sm">{error}</span>
                    </div>
                  )}
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Your Name *</label>
                      <input type="text" name="name" required value={formData.name} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
                      <input type="email" name="email" required value={formData.email} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Subject *</label>
                    <select name="subject" required value={formData.subject} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]">
                      <option value="">Select a subject</option>
                      <option value="general">General Inquiry</option>
                      <option value="submissions">Manuscript Submissions</option>
                      <option value="subscriptions">Subscriptions & Access</option>
                      <option value="partnerships">Partnership Opportunities</option>
                      <option value="technical">Technical Support</option>
                      <option value="feedback">Feedback & Suggestions</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Message *</label>
                    <textarea name="message" required rows={6} value={formData.message} onChange={handleChange} placeholder="How can we help you?" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]" />
                  </div>
                  <button type="submit" disabled={isSubmitting} className="w-full md:w-auto px-8 py-3 bg-[#C8922A] text-white font-semibold rounded-lg hover:bg-[#B07E25] transition-colors flex items-center justify-center disabled:opacity-50">
                    <Send className="w-5 h-5 mr-2" />
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>

            <div className="rounded-lg overflow-hidden h-64 mt-8 border">
              <iframe
                title="Office location"
                src={settings.mapEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
