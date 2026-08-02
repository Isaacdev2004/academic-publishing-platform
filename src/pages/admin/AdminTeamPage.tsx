import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import {
  adminCreateTeamMember,
  adminDeleteTeamMember,
  adminFetchTeamMembers,
  adminUpdateTeamMember,
  emptyTeamMemberForm,
} from '../../services/adminContentService';
import { useContent } from '../../context/ContentContext';
import { TeamMember } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
  labelClassName,
  slugifyId,
} from '../../components/admin/AdminUi';

const AdminTeamPage: React.FC = () => {
  const { refresh } = useContent();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyTeamMemberForm());
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadMembers = async () => {
    setIsLoading(true);
    setError('');
    try {
      setMembers(await adminFetchTeamMembers());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load team members');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.bio.toLowerCase().includes(q)
    );
  }, [members, searchQuery]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyTeamMemberForm());
    setSaveError('');
    setModalOpen(true);
  };

  const openEdit = (member: TeamMember) => {
    setEditingId(member.id);
    setForm({ ...member, id: member.id });
    setSaveError('');
    setModalOpen(true);
  };

  const handleDelete = async (member: TeamMember) => {
    if (!window.confirm(`Delete "${member.name}"?`)) return;
    try {
      await adminDeleteTeamMember(member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      await refresh();
      setSuccessMessage('Team member deleted.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete team member');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    const payload = {
      ...form,
      id: form.id || slugifyId(form.name, 'tm'),
    };
    try {
      if (editingId) {
        const updated = await adminUpdateTeamMember(editingId, payload);
        setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        setSuccessMessage('Team member updated.');
      } else {
        const created = await adminCreateTeamMember(payload);
        setMembers((prev) => [created, ...prev]);
        setSuccessMessage('Team member created.');
      }
      await refresh();
      setModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save team member');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading team members..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Team</h2>
          <p className="text-gray-600 text-sm">Manage editorial and leadership team profiles.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#C8922A] text-white rounded-lg hover:bg-[#B07E25]"
        >
          <Plus className="w-4 h-4" /> Add Member
        </button>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search team members..."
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
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Title</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Bio</th>
                <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length > 0 ? (
                filtered.map((member) => (
                  <tr key={member.id} className="hover:bg-[#F9F8F6]/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={member.image} alt={member.name} className="w-10 h-10 rounded-full object-cover" />
                        <span className="font-medium text-[#1A3A5C]">{member.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{member.title}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{member.bio}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button type="button" onClick={() => openEdit(member)} className="p-2 text-[#1A3A5C] hover:bg-gray-100 rounded">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(member)} className="p-2 text-red-600 hover:bg-red-50 rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-gray-500">No team members found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <AdminModal title={editingId ? 'Edit Team Member' : 'Add Team Member'} onClose={() => setModalOpen(false)} wide>
          <AdminAlert type="error" message={saveError} />
          <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {!editingId && (
              <div>
                <label className={labelClassName}>ID (slug)</label>
                <input
                  className={inputClassName}
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  placeholder="Auto-generated from name if empty"
                />
              </div>
            )}
            <div>
              <label className={labelClassName}>Name *</label>
              <input className={inputClassName} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Title *</label>
              <input className={inputClassName} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Bio *</label>
              <textarea className={inputClassName} required rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Image URL *</label>
              <input className={inputClassName} required value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
            </div>
            <button type="submit" disabled={isSaving} className="w-full py-2.5 bg-[#C8922A] text-white font-medium rounded-lg disabled:opacity-50">
              {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Member'}
            </button>
          </form>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminTeamPage;
