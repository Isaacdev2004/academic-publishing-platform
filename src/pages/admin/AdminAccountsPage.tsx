import React, { useEffect, useMemo, useState } from 'react';
import { Search, Pencil, X, Save, AlertCircle } from 'lucide-react';
import { fetchAllAccounts, updateAccount } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import { User, UserRole } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';

const roleLabels: Record<UserRole, string> = {
  reader: 'Reader',
  author: 'Author',
  admin: 'Administrator',
};

const roleBadgeStyles: Record<UserRole, string> = {
  reader: 'bg-blue-100 text-blue-800',
  author: 'bg-purple-100 text-purple-800',
  admin: 'bg-amber-100 text-amber-800',
};

const AdminAccountsPage: React.FC = () => {
  const { user: currentUser, refreshUser } = useAuth();
  const [accounts, setAccounts] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingAccount, setEditingAccount] = useState<User | null>(null);
  const [formData, setFormData] = useState({ name: '', institution: '', role: 'reader' as UserRole });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadAccounts = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchAllAccounts();
      setAccounts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load accounts');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const filteredAccounts = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return accounts.filter((account) => {
      const matchesRole = roleFilter === 'all' || account.role === roleFilter;
      const matchesQuery =
        !query ||
        account.name.toLowerCase().includes(query) ||
        account.email.toLowerCase().includes(query) ||
        account.institution.toLowerCase().includes(query);
      return matchesRole && matchesQuery;
    });
  }, [accounts, searchQuery, roleFilter]);

  const openEditModal = (account: User) => {
    setEditingAccount(account);
    setFormData({
      name: account.name,
      institution: account.institution,
      role: account.role,
    });
    setSaveError('');
  };

  const closeEditModal = () => {
    setEditingAccount(null);
    setSaveError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;

    setIsSaving(true);
    setSaveError('');
    try {
      const updated = await updateAccount(editingAccount.id, formData);
      setAccounts((prev) =>
        prev.map((account) => (account.id === updated.id ? updated : account))
      );
      if (updated.id === currentUser?.id) {
        await refreshUser();
      }
      setSuccessMessage(`Updated ${updated.name}'s account.`);
      closeEditModal();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to update account');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading accounts..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C] mb-2">
          Account Management
        </h2>
        <p className="text-gray-600">
          View and manage user profiles, institutions, and access roles.
        </p>
      </div>

      {successMessage && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-800 rounded-lg text-sm">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, or institution..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
          className="px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
        >
          <option value="all">All Roles</option>
          <option value="reader">Readers</option>
          <option value="author">Authors</option>
          <option value="admin">Administrators</option>
        </select>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F9F8F6] border-b">
              <tr>
                <th className="text-left px-6 py-4 font-semibold text-[#1A3A5C]">Name</th>
                <th className="text-left px-6 py-4 font-semibold text-[#1A3A5C]">Email</th>
                <th className="text-left px-6 py-4 font-semibold text-[#1A3A5C]">Institution</th>
                <th className="text-left px-6 py-4 font-semibold text-[#1A3A5C]">Role</th>
                <th className="text-left px-6 py-4 font-semibold text-[#1A3A5C]">Joined</th>
                <th className="text-right px-6 py-4 font-semibold text-[#1A3A5C]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredAccounts.length > 0 ? (
                filteredAccounts.map((account) => (
                  <tr key={account.id} className="hover:bg-[#F9F8F6]/50">
                    <td className="px-6 py-4 font-medium text-[#1A3A5C]">
                      {account.name}
                      {account.id === currentUser?.id && (
                        <span className="ml-2 text-xs text-gray-500">(You)</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{account.email}</td>
                    <td className="px-6 py-4 text-gray-600">{account.institution || '—'}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium capitalize ${roleBadgeStyles[account.role]}`}
                      >
                        {roleLabels[account.role]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(account.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(account)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[#1A3A5C] border border-gray-300 rounded hover:bg-[#F9F8F6] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No accounts match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingAccount && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-['Playfair_Display'] text-xl font-bold text-[#1A3A5C]">
                Edit Account
              </h3>
              <button
                type="button"
                onClick={closeEditModal}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-4">{editingAccount.email}</p>

            {saveError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {saveError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Institution</label>
                <input
                  type="text"
                  required
                  value={formData.institution}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, institution: e.target.value }))
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, role: e.target.value as UserRole }))
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8922A]"
                >
                  <option value="reader">Reader</option>
                  <option value="author">Author</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 bg-[#C8922A] text-white font-medium rounded-lg hover:bg-[#B07E25] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAccountsPage;
