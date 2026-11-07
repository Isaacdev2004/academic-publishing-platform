import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import {
  adminCreateJournal,
  adminDeleteJournal,
  adminFetchJournals,
  adminUpdateJournal,
  emptyJournalForm,
} from '../../services/adminContentService';
import { useContent } from '../../context/ContentContext';
import {
  accessTypeLabels,
  disciplineLabels,
  publicationTypeLabels,
} from '../../data';
import { Journal } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
  labelClassName,
  parseCommaList,
  slugifyId,
} from '../../components/admin/AdminUi';
import FileUploadField from '../../components/admin/FileUploadField';

const AdminJournalsPage: React.FC = () => {
  const { refresh } = useContent();
  const [journals, setJournals] = useState<Journal[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyJournalForm());
  const [keywordsText, setKeywordsText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadJournals = async () => {
    setIsLoading(true);
    setError('');
    try {
      setJournals(await adminFetchJournals());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load journals');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadJournals();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return journals;
    return journals.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.issn.toLowerCase().includes(q) ||
        j.editorName.toLowerCase().includes(q)
    );
  }, [journals, searchQuery]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyJournalForm());
    setKeywordsText('');
    setSaveError('');
    setModalOpen(true);
  };

  const openEdit = (journal: Journal) => {
    setEditingId(journal.id);
    setForm({ ...journal, id: journal.id });
    setKeywordsText(journal.keywords.join(', '));
    setSaveError('');
    setModalOpen(true);
  };

  const handleDelete = async (journal: Journal) => {
    if (!window.confirm(`Delete "${journal.title}"? This also removes related issues and articles.`)) return;
    try {
      await adminDeleteJournal(journal.id);
      setJournals((prev) => prev.filter((j) => j.id !== journal.id));
      await refresh();
      setSuccessMessage('Journal deleted.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete journal');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    const payload = {
      ...form,
      keywords: parseCommaList(keywordsText),
      id: form.id || slugifyId(form.title, 'j'),
    };
    try {
      if (editingId) {
        const updated = await adminUpdateJournal(editingId, payload);
        setJournals((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
        setSuccessMessage('Journal updated.');
      } else {
        const created = await adminCreateJournal(payload);
        setJournals((prev) => [created, ...prev]);
        setSuccessMessage('Journal created.');
      }
      await refresh();
      setModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save journal');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading journals..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Journals</h2>
          <p className="text-gray-600 text-sm">Add, edit, or remove journals from the catalog.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#C8922A] text-white rounded-lg hover:bg-[#B07E25]"
        >
          <Plus className="w-4 h-4" /> Add Journal
        </button>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Search journals..."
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
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Title</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">ISSN</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Discipline</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Access</th>
                <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((journal) => (
                <tr key={journal.id} className="hover:bg-[#F9F8F6]/50">
                  <td className="px-4 py-3 font-medium text-[#1A3A5C]">{journal.title}</td>
                  <td className="px-4 py-3 text-gray-600">{journal.issn}</td>
                  <td className="px-4 py-3 text-gray-600">{disciplineLabels[journal.discipline]}</td>
                  <td className="px-4 py-3 text-gray-600">{accessTypeLabels[journal.accessType]}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <Link
                      to={`/admin/journals/${journal.id}/articles`}
                      className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-[#C8922A] border border-[#C8922A] rounded hover:bg-[#F9F8F6]"
                    >
                      Articles
                    </Link>
                    <button type="button" onClick={() => openEdit(journal)} className="p-2 text-[#1A3A5C] hover:bg-gray-100 rounded">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => handleDelete(journal)} className="p-2 text-red-600 hover:bg-red-50 rounded">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <AdminModal title={editingId ? 'Edit Journal' : 'Add Journal'} onClose={() => setModalOpen(false)} wide>
          <AdminAlert type="error" message={saveError} />
          <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {!editingId && (
              <div>
                <label className={labelClassName}>ID (slug)</label>
                <input
                  className={inputClassName}
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  placeholder="Auto-generated from title if empty"
                />
              </div>
            )}
            <div>
              <label className={labelClassName}>Title *</label>
              <input className={inputClassName} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>ISSN *</label>
                <input className={inputClassName} required value={form.issn} onChange={(e) => setForm({ ...form, issn: e.target.value })} />
              </div>
              <div>
                <label className={labelClassName}>Established Year *</label>
                <input type="number" className={inputClassName} required value={form.establishedYear} onChange={(e) => setForm({ ...form, establishedYear: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className={labelClassName}>Description *</label>
              <textarea className={inputClassName} required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClassName}>Discipline</label>
                <select className={inputClassName} value={form.discipline} onChange={(e) => setForm({ ...form, discipline: e.target.value as Journal['discipline'] })}>
                  {Object.entries(disciplineLabels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClassName}>Publication Type</label>
                <select className={inputClassName} value={form.publicationType} onChange={(e) => setForm({ ...form, publicationType: e.target.value as Journal['publicationType'] })}>
                  {Object.entries(publicationTypeLabels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClassName}>Access Type</label>
                <select className={inputClassName} value={form.accessType} onChange={(e) => setForm({ ...form, accessType: e.target.value as Journal['accessType'] })}>
                  {Object.entries(accessTypeLabels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelClassName}>Editor Name *</label>
              <input className={inputClassName} required value={form.editorName} onChange={(e) => setForm({ ...form, editorName: e.target.value })} />
            </div>
            <FileUploadField
              label="Cover Image *"
              bucket="public-assets"
              folder="journal-covers"
              accept="image/*"
              value={form.coverImage}
              onChange={(url) => setForm({ ...form, coverImage: url })}
            />
            <div>
              <label className={labelClassName}>Keywords (comma-separated)</label>
              <input className={inputClassName} value={keywordsText} onChange={(e) => setKeywordsText(e.target.value)} />
            </div>
            <button type="submit" disabled={isSaving} className="w-full py-2.5 bg-[#C8922A] text-white font-medium rounded-lg disabled:opacity-50">
              {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Journal'}
            </button>
          </form>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminJournalsPage;
