import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Pencil, Trash2 } from 'lucide-react';
import {
  adminCreateArticle,
  adminDeleteArticle,
  adminFetchArticlesByJournal,
  adminFetchJournals,
  adminUpdateArticle,
  authorsToText,
  emptyArticleForm,
  AdminArticleForm,
} from '../../services/adminContentService';
import { useContent } from '../../context/ContentContext';
import { Article } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import FileUploadField from '../../components/admin/FileUploadField';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
  labelClassName,
  slugifyId,
} from '../../components/admin/AdminUi';

const AdminJournalArticlesPage: React.FC = () => {
  const { journalId = '' } = useParams();
  const { refresh } = useContent();
  const [journalTitle, setJournalTitle] = useState('');
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AdminArticleForm>(emptyArticleForm(journalId));
  const [authorsText, setAuthorsText] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const journals = await adminFetchJournals();
      const journal = journals.find((j) => j.id === journalId);
      setJournalTitle(journal?.title ?? journalId);
      setArticles(await adminFetchArticlesByJournal(journalId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load articles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (journalId) load();
  }, [journalId]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyArticleForm(journalId));
    setAuthorsText('');
    setKeywordsText('');
    setSaveError('');
    setModalOpen(true);
  };

  const openEdit = (article: Article) => {
    setEditingId(article.id);
    setForm({
      id: article.id,
      journalId: article.journalId,
      issueId: article.issueId,
      title: article.title,
      abstract: article.abstract,
      pageRange: article.pageRange,
      doi: article.doi ?? '',
      pdfUrl: article.pdfUrl,
      publishedDate: article.publishedDate,
      accessType: article.accessType,
      price: article.price,
      allowDownload: article.allowDownload,
    });
    setAuthorsText(authorsToText(article.authors));
    setKeywordsText(article.keywords.join(', '));
    setSaveError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    const payload = {
      ...form,
      id: form.id || slugifyId(form.title, 'art'),
      allowDownload: form.accessType === 'open' ? form.allowDownload : false,
    };
    try {
      if (editingId) {
        await adminUpdateArticle(editingId, payload, authorsText, keywordsText);
        setSuccessMessage('Article updated.');
      } else {
        await adminCreateArticle(payload, authorsText, keywordsText);
        setSuccessMessage('Article created.');
      }
      await refresh();
      await load();
      setModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save article');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (article: Article) => {
    if (!window.confirm(`Delete "${article.title}"?`)) return;
    try {
      await adminDeleteArticle(article.id);
      await refresh();
      setArticles((prev) => prev.filter((a) => a.id !== article.id));
      setSuccessMessage('Article deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete article');
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading journal articles..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link to="/admin/journals" className="inline-flex items-center text-sm text-[#1A3A5C] hover:text-[#C8922A] mb-2">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to journals
          </Link>
          <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">{journalTitle}</h2>
          <p className="text-gray-600 text-sm">Create and manage articles under this journal outlet.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-[#C8922A] text-white rounded-lg hover:bg-[#B07E25]">
          <Plus className="w-4 h-4" /> Add Article
        </button>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F9F8F6] border-b">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Title</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Access</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Price (₦)</th>
              <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {articles.map((article) => (
              <tr key={article.id}>
                <td className="px-4 py-3 font-medium text-[#1A3A5C]">{article.title}</td>
                <td className="px-4 py-3 capitalize">{article.accessType}</td>
                <td className="px-4 py-3">{article.price}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button type="button" onClick={() => openEdit(article)} className="p-2 text-[#1A3A5C] hover:bg-gray-100 rounded"><Pencil className="w-4 h-4" /></button>
                  <button type="button" onClick={() => handleDelete(article)} className="p-2 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {articles.length === 0 && <p className="p-6 text-center text-gray-500">No articles yet. Add Article 1, 2, 3…</p>}
      </div>

      {modalOpen && (
        <AdminModal title={editingId ? 'Edit Article' : 'Add Article'} onClose={() => setModalOpen(false)} wide>
          <AdminAlert type="error" message={saveError} />
          <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div>
              <label className={labelClassName}>Title *</label>
              <input className={inputClassName} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Abstract *</label>
              <textarea className={inputClassName} required rows={3} value={form.abstract} onChange={(e) => setForm({ ...form, abstract: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Authors (one per line, optional | institution)</label>
              <textarea className={inputClassName} rows={3} value={authorsText} onChange={(e) => setAuthorsText(e.target.value)} placeholder={'Dr. Ada Okafor | University of Lagos'} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>Access *</label>
                <select className={inputClassName} value={form.accessType} onChange={(e) => setForm({ ...form, accessType: e.target.value as AdminArticleForm['accessType'], allowDownload: e.target.value === 'open' })}>
                  <option value="open">Open access (read + optional download)</option>
                  <option value="closed">Closed access (pay to read online)</option>
                </select>
              </div>
              <div>
                <label className={labelClassName}>Price (₦)</label>
                <input type="number" className={inputClassName} min={0} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} disabled={form.accessType === 'open'} />
              </div>
            </div>
            {form.accessType === 'open' && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.allowDownload} onChange={(e) => setForm({ ...form, allowDownload: e.target.checked })} />
                Allow PDF download
              </label>
            )}
            <FileUploadField label="Article PDF *" bucket="article-files" folder="articles" accept=".pdf,application/pdf" value={form.pdfUrl} onChange={(url) => setForm({ ...form, pdfUrl: url })} />
            <div>
              <label className={labelClassName}>Keywords (comma-separated)</label>
              <input className={inputClassName} value={keywordsText} onChange={(e) => setKeywordsText(e.target.value)} />
            </div>
            <button type="submit" disabled={isSaving} className="w-full py-2.5 bg-[#C8922A] text-white font-medium rounded-lg disabled:opacity-50">
              {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Article'}
            </button>
          </form>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminJournalArticlesPage;
