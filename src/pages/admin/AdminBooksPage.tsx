import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import {
  adminCreateBook,
  adminDeleteBook,
  adminFetchBooks,
  adminUpdateBook,
  emptyBookForm,
} from '../../services/adminContentService';
import { useContent } from '../../context/ContentContext';
import { Book } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
  labelClassName,
  parseCommaList,
  parseLineList,
  slugifyId,
} from '../../components/admin/AdminUi';
import FileUploadField from '../../components/admin/FileUploadField';
import { formatNaira } from '../../utils/currency';

const AdminBooksPage: React.FC = () => {
  const { refresh } = useContent();
  const [books, setBooks] = useState<Book[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyBookForm());
  const [categoriesText, setCategoriesText] = useState('');
  const [tocText, setTocText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadBooks = async () => {
    setIsLoading(true);
    setError('');
    try {
      setBooks(await adminFetchBooks());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load books');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBooks();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q)
    );
  }, [books, searchQuery]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyBookForm());
    setCategoriesText('');
    setTocText('');
    setSaveError('');
    setModalOpen(true);
  };

  const openEdit = (book: Book) => {
    setEditingId(book.id);
    setForm({ ...book, sampleChapterUrl: book.sampleChapterUrl ?? '' });
    setCategoriesText(book.categories.join(', '));
    setTocText(book.tableOfContents.join('\n'));
    setSaveError('');
    setModalOpen(true);
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Delete "${book.title}"?`)) return;
    try {
      await adminDeleteBook(book.id);
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
      await refresh();
      setSuccessMessage('Book deleted.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete book');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError('');
    const payload = {
      ...form,
      id: form.id || slugifyId(form.title, 'b'),
      categories: parseCommaList(categoriesText),
      tableOfContents: parseLineList(tocText),
      sampleChapterUrl: form.sampleChapterUrl || undefined,
    };
    try {
      if (editingId) {
        const updated = await adminUpdateBook(editingId, payload);
        setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        setSuccessMessage('Book updated.');
      } else {
        const created = await adminCreateBook(payload);
        setBooks((prev) => [created, ...prev]);
        setSuccessMessage('Book created.');
      }
      await refresh();
      setModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save book');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading books..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Books</h2>
          <p className="text-gray-600 text-sm">Manage the academic bookshop catalog.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-[#C8922A] text-white rounded-lg hover:bg-[#B07E25]">
          <Plus className="w-4 h-4" /> Add Book
        </button>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input type="text" placeholder="Search books..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`${inputClassName} pl-10`} />
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F9F8F6] border-b">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Title</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Author</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">ISBN</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Price</th>
              <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((book) => (
              <tr key={book.id} className="hover:bg-[#F9F8F6]/50">
                <td className="px-4 py-3 font-medium text-[#1A3A5C]">{book.title}</td>
                <td className="px-4 py-3 text-gray-600">{book.author}</td>
                <td className="px-4 py-3 text-gray-600">{book.isbn}</td>
                <td className="px-4 py-3 text-gray-600">{formatNaira(book.price)}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button type="button" onClick={() => openEdit(book)} className="p-2 text-[#1A3A5C] hover:bg-gray-100 rounded"><Pencil className="w-4 h-4" /></button>
                  <button type="button" onClick={() => handleDelete(book)} className="p-2 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <AdminModal title={editingId ? 'Edit Book' : 'Add Book'} onClose={() => setModalOpen(false)} wide>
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
                <label className={labelClassName}>Author *</label>
                <input className={inputClassName} required value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
              </div>
              <div>
                <label className={labelClassName}>ISBN *</label>
                <input className={inputClassName} required value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClassName}>Price *</label>
                <input type="number" step="0.01" className={inputClassName} required value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelClassName}>Pages *</label>
                <input type="number" className={inputClassName} required value={form.pages} onChange={(e) => setForm({ ...form, pages: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelClassName}>Published Year *</label>
                <input type="number" className={inputClassName} required value={form.publishedYear} onChange={(e) => setForm({ ...form, publishedYear: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className={labelClassName}>Description *</label>
              <textarea className={inputClassName} required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <label className={labelClassName}>Author Bio *</label>
              <textarea className={inputClassName} required rows={2} value={form.authorBio} onChange={(e) => setForm({ ...form, authorBio: e.target.value })} />
            </div>
            <FileUploadField
              label="Cover Image *"
              bucket="public-assets"
              folder="book-covers"
              accept="image/*"
              value={form.coverImage}
              onChange={(url) => setForm({ ...form, coverImage: url })}
            />
            <div>
              <label className={labelClassName}>Categories (comma-separated)</label>
              <input className={inputClassName} value={categoriesText} onChange={(e) => setCategoriesText(e.target.value)} />
            </div>
            <div>
              <label className={labelClassName}>Table of Contents (one chapter per line)</label>
              <textarea className={inputClassName} rows={4} value={tocText} onChange={(e) => setTocText(e.target.value)} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>Sample Chapter URL</label>
                <input className={inputClassName} value={form.sampleChapterUrl} onChange={(e) => setForm({ ...form, sampleChapterUrl: e.target.value })} />
              </div>
              <FileUploadField
                label="Book PDF *"
                bucket="book-files"
                folder="books"
                accept=".pdf,application/pdf"
                value={form.downloadUrl}
                onChange={(url) => setForm({ ...form, downloadUrl: url })}
              />
            </div>
            <button type="submit" disabled={isSaving} className="w-full py-2.5 bg-[#C8922A] text-white font-medium rounded-lg disabled:opacity-50">
              {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Book'}
            </button>
          </form>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminBooksPage;
