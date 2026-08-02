import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import {
  adminCreateNews,
  adminDeleteNews,
  adminFetchNews,
  adminUpdateNews,
  emptyNewsForm,
} from '../../services/adminContentService';
import { useContent } from '../../context/ContentContext';
import { NewsPost } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
  labelClassName,
  slugifyId,
} from '../../components/admin/AdminUi';

const categoryLabels: Record<NewsPost['category'], string> = {
  news: 'News',
  events: 'Events',
  'call-for-papers': 'Call for Papers',
  'new-publications': 'New Publications',
};

const AdminNewsPage: React.FC = () => {
  const { refresh } = useContent();
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyNewsForm());
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadPosts = async () => {
    setIsLoading(true);
    setError('');
    try {
      setPosts(await adminFetchNews());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load news');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q)
    );
  }, [posts, searchQuery]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyNewsForm());
    setSaveError('');
    setModalOpen(true);
  };

  const openEdit = (post: NewsPost) => {
    setEditingId(post.id);
    setForm({ ...post });
    setSaveError('');
    setModalOpen(true);
  };

  const handleDelete = async (post: NewsPost) => {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    try {
      await adminDeleteNews(post.id);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      await refresh();
      setSuccessMessage('News post deleted.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete news post');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    const payload = {
      ...form,
      id: form.id || slugifyId(form.title, 'n'),
    };
    try {
      if (editingId) {
        const updated = await adminUpdateNews(editingId, payload);
        setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setSuccessMessage('News post updated.');
      } else {
        const created = await adminCreateNews(payload);
        setPosts((prev) => [created, ...prev]);
        setSuccessMessage('News post created.');
      }
      await refresh();
      setModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save news post');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading news..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">News & Announcements</h2>
          <p className="text-gray-600 text-sm">Publish and manage platform announcements.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-[#C8922A] text-white rounded-lg hover:bg-[#B07E25]">
          <Plus className="w-4 h-4" /> Add Post
        </button>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input type="text" placeholder="Search news..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`${inputClassName} pl-10`} />
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F9F8F6] border-b">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Title</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Category</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Author</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Published</th>
              <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((post) => (
              <tr key={post.id} className="hover:bg-[#F9F8F6]/50">
                <td className="px-4 py-3 font-medium text-[#1A3A5C]">{post.title}</td>
                <td className="px-4 py-3 text-gray-600">{categoryLabels[post.category]}</td>
                <td className="px-4 py-3 text-gray-600">{post.author}</td>
                <td className="px-4 py-3 text-gray-600">{new Date(post.publishedDate).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button type="button" onClick={() => openEdit(post)} className="p-2 text-[#1A3A5C] hover:bg-gray-100 rounded"><Pencil className="w-4 h-4" /></button>
                  <button type="button" onClick={() => handleDelete(post)} className="p-2 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <AdminModal title={editingId ? 'Edit News Post' : 'Add News Post'} onClose={() => setModalOpen(false)} wide>
          <AdminAlert type="error" message={saveError} />
          <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {!editingId && (
              <div>
                <label className={labelClassName}>ID (slug)</label>
                <input className={inputClassName} value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} placeholder="Auto-generated if empty" />
              </div>
            )}
            <div>
              <label className={labelClassName}>Title *</label>
              <input className={inputClassName} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>Category</label>
                <select className={inputClassName} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as NewsPost['category'] })}>
                  {Object.entries(categoryLabels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClassName}>Published Date *</label>
                <input type="date" className={inputClassName} required value={form.publishedDate} onChange={(e) => setForm({ ...form, publishedDate: e.target.value })} />
              </div>
            </div>
            <div>
              <label className={labelClassName}>Author *</label>
              <input className={inputClassName} required value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Excerpt *</label>
              <textarea className={inputClassName} required rows={2} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Content *</label>
              <textarea className={inputClassName} required rows={5} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Featured Image URL *</label>
              <input className={inputClassName} required value={form.featuredImage} onChange={(e) => setForm({ ...form, featuredImage: e.target.value })} />
            </div>
            <button type="submit" disabled={isSaving} className="w-full py-2.5 bg-[#C8922A] text-white font-medium rounded-lg disabled:opacity-50">
              {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Post'}
            </button>
          </form>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminNewsPage;
