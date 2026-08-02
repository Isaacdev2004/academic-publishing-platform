import React, { useEffect, useMemo, useState } from 'react';
import { Search, Eye } from 'lucide-react';
import {
  adminFetchContactMessages,
  AdminContactMessage,
} from '../../services/adminContentService';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
} from '../../components/admin/AdminUi';

const AdminContactsPage: React.FC = () => {
  const [messages, setMessages] = useState<AdminContactMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState<AdminContactMessage | null>(null);

  const loadMessages = async () => {
    setIsLoading(true);
    setError('');
    try {
      setMessages(await adminFetchContactMessages());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load contact messages');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
    );
  }, [messages, searchQuery]);

  if (isLoading) return <LoadingSpinner message="Loading contact messages..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Contact Messages</h2>
        <p className="text-gray-600 text-sm">View messages submitted through the contact form.</p>
      </div>

      <AdminAlert type="error" message={error} />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search by name, email, subject, or message..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={`${inputClassName} pl-10`}
        />
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F9F8F6] border-b">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Name</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Email</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Subject</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Received</th>
                <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length > 0 ? (
                filtered.map((msg) => (
                  <tr key={msg.id} className="hover:bg-[#F9F8F6]/50">
                    <td className="px-4 py-3 font-medium text-[#1A3A5C]">{msg.name}</td>
                    <td className="px-4 py-3 text-gray-600">{msg.email}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{msg.subject}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {new Date(msg.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setViewing(msg)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[#1A3A5C] border border-gray-300 rounded hover:bg-gray-50"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-gray-500">No messages found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {viewing && (
        <AdminModal title="Contact Message" onClose={() => setViewing(null)} wide>
          <div className="space-y-4">
            <dl className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">From</dt>
                <dd className="font-medium text-[#1A3A5C]">{viewing.name}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Email</dt>
                <dd className="font-medium text-[#1A3A5C]">
                  <a href={`mailto:${viewing.email}`} className="text-[#C8922A] hover:underline">{viewing.email}</a>
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Subject</dt>
                <dd className="font-medium text-[#1A3A5C]">{viewing.subject}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Received</dt>
                <dd className="font-medium text-[#1A3A5C]">{new Date(viewing.createdAt).toLocaleString()}</dd>
              </div>
            </dl>
            <div>
              <dt className="text-sm text-gray-500 mb-1">Message</dt>
              <dd className="text-gray-700 text-sm leading-relaxed bg-[#F9F8F6] rounded-lg p-4 whitespace-pre-wrap">{viewing.message}</dd>
            </div>
          </div>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminContactsPage;
