import React, { useEffect, useMemo, useState } from 'react';
import { Search, Eye, Save } from 'lucide-react';
import {
  adminFetchSubmissions,
  adminUpdateSubmissionStatus,
  AdminSubmission,
} from '../../services/adminContentService';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
  labelClassName,
} from '../../components/admin/AdminUi';

const statusLabels: Record<AdminSubmission['status'], string> = {
  pending: 'Pending',
  reviewing: 'Under Review',
  accepted: 'Accepted',
  rejected: 'Rejected',
};

const statusStyles: Record<AdminSubmission['status'], string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  reviewing: 'bg-blue-100 text-blue-800',
  accepted: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

const AdminSubmissionsPage: React.FC = () => {
  const [submissions, setSubmissions] = useState<AdminSubmission[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminSubmission['status'] | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [viewing, setViewing] = useState<AdminSubmission | null>(null);
  const [newStatus, setNewStatus] = useState<AdminSubmission['status']>('pending');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadSubmissions = async () => {
    setIsLoading(true);
    setError('');
    try {
      setSubmissions(await adminFetchSubmissions());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load submissions');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return submissions.filter((s) => {
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchesQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.authors.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [submissions, searchQuery, statusFilter]);

  const openView = (submission: AdminSubmission) => {
    setViewing(submission);
    setNewStatus(submission.status);
    setSaveError('');
  };

  const handleStatusUpdate = async () => {
    if (!viewing) return;
    setIsSaving(true);
    setSaveError('');
    try {
      const updated = await adminUpdateSubmissionStatus(viewing.id, newStatus);
      setSubmissions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setViewing(updated);
      setSuccessMessage('Submission status updated.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingSpinner message="Loading submissions..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Manuscript Submissions</h2>
        <p className="text-gray-600 text-sm">Review submitted manuscripts and update their review status.</p>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title, author, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${inputClassName} pl-10`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as AdminSubmission['status'] | 'all')}
          className={inputClassName}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="reviewing">Under Review</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F9F8F6] border-b">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Title</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Authors</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Email</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Status</th>
              <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Submitted</th>
              <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length > 0 ? (
              filtered.map((submission) => (
                <tr key={submission.id} className="hover:bg-[#F9F8F6]/50">
                  <td className="px-4 py-3 font-medium text-[#1A3A5C] max-w-xs truncate">{submission.title}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{submission.authors}</td>
                  <td className="px-4 py-3 text-gray-600">{submission.email}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${statusStyles[submission.status]}`}>
                      {statusLabels[submission.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(submission.submittedDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openView(submission)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-[#1A3A5C] border border-gray-300 rounded hover:bg-gray-50"
                    >
                      <Eye className="w-3.5 h-3.5" /> Review
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                  No submissions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {viewing && (
        <AdminModal title="Review Submission" onClose={() => setViewing(null)} wide>
          <AdminAlert type="error" message={saveError} />
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div>
              <h4 className="font-semibold text-[#1A3A5C] text-lg">{viewing.title}</h4>
              <p className="text-sm text-gray-500 mt-1">
                Submitted {new Date(viewing.submittedDate).toLocaleString()}
              </p>
            </div>

            <dl className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Authors</dt>
                <dd className="font-medium text-[#1A3A5C]">{viewing.authors}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Email</dt>
                <dd className="font-medium text-[#1A3A5C]">{viewing.email}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Institution</dt>
                <dd className="font-medium text-[#1A3A5C]">{viewing.institution}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Keywords</dt>
                <dd className="font-medium text-[#1A3A5C]">{viewing.keywords.join(', ') || '—'}</dd>
              </div>
            </dl>

            <div>
              <dt className="text-sm text-gray-500 mb-1">Abstract</dt>
              <dd className="text-gray-700 text-sm leading-relaxed bg-[#F9F8F6] rounded-lg p-4">{viewing.abstract}</dd>
            </div>

            {viewing.fileUrl && (
              <div>
                <dt className="text-sm text-gray-500 mb-1">Manuscript File</dt>
                <dd className="text-sm text-[#1A3A5C] font-mono bg-[#F9F8F6] rounded-lg p-3 break-all">{viewing.fileUrl}</dd>
              </div>
            )}

            <div className="border-t pt-4">
              <label className={labelClassName}>Review Status</label>
              <select
                className={inputClassName}
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as AdminSubmission['status'])}
              >
                {Object.entries(statusLabels).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleStatusUpdate}
                disabled={isSaving || newStatus === viewing.status}
                className="mt-3 w-full py-2.5 bg-[#1A3A5C] text-white font-medium rounded-lg hover:bg-[#152C47] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </AdminModal>
      )}
    </div>
  );
};

export default AdminSubmissionsPage;
