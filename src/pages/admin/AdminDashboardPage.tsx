import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  PenLine,
  Shield,
  ArrowRight,
  BookOpen,
  Library,
  Newspaper,
  FileText,
  Clock,
} from 'lucide-react';
import { fetchAccountStats, AccountStats } from '../../services/adminService';
import { fetchContentStats, ContentStats } from '../../services/adminContentService';
import LoadingSpinner from '../../components/LoadingSpinner';

const AdminDashboardPage: React.FC = () => {
  const [accountStats, setAccountStats] = useState<AccountStats | null>(null);
  const [contentStats, setContentStats] = useState<ContentStats | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchAccountStats(), fetchContentStats()])
      .then(([accounts, content]) => {
        setAccountStats(accounts);
        setContentStats(content);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load stats'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <LoadingSpinner message="Loading admin overview..." />;

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center text-red-600">
        {error}
      </div>
    );
  }

  const accountCards = [
    { label: 'Total Accounts', value: accountStats?.total ?? 0, icon: Users, color: 'text-[#1A3A5C]' },
    { label: 'Readers', value: accountStats?.readers ?? 0, icon: UserCheck, color: 'text-blue-600' },
    { label: 'Authors', value: accountStats?.authors ?? 0, icon: PenLine, color: 'text-purple-600' },
    { label: 'Administrators', value: accountStats?.admins ?? 0, icon: Shield, color: 'text-[#C8922A]' },
  ];

  const contentCards = [
    { label: 'Journals', value: contentStats?.journals ?? 0, icon: BookOpen, to: '/admin/journals' },
    { label: 'Books', value: contentStats?.books ?? 0, icon: Library, to: '/admin/books' },
    { label: 'News Posts', value: contentStats?.news ?? 0, icon: Newspaper, to: '/admin/news' },
    { label: 'Submissions', value: contentStats?.submissions ?? 0, icon: FileText, to: '/admin/submissions' },
  ];

  const quickLinks = [
    { label: 'Manage Accounts', to: '/admin/accounts' },
    { label: 'Manage Journals', to: '/admin/journals' },
    { label: 'Manage Books', to: '/admin/books' },
    { label: 'Manage News', to: '/admin/news' },
    { label: 'Review Submissions', to: '/admin/submissions' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C] mb-2">
          Platform Overview
        </h2>
        <p className="text-gray-600">
          Monitor users, content, and pending manuscript reviews from one place.
        </p>
      </div>

      {(contentStats?.pendingSubmissions ?? 0) > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center gap-3 text-amber-900 text-sm">
          <Clock className="w-5 h-5 flex-shrink-0" />
          <span>
            <strong>{contentStats?.pendingSubmissions}</strong> manuscript submission
            {(contentStats?.pendingSubmissions ?? 0) === 1 ? '' : 's'} awaiting review.{' '}
            <Link to="/admin/submissions" className="underline font-medium">
              Review now
            </Link>
          </span>
        </div>
      )}

      <section>
        <h3 className="font-semibold text-[#1A3A5C] mb-4">Accounts</h3>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {accountCards.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-3">
                <Icon className={`w-8 h-8 ${color}`} />
                <span className="text-3xl font-bold text-[#1A3A5C]">{value}</span>
              </div>
              <p className="text-gray-600 text-sm">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-[#1A3A5C] mb-4">Content</h3>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {contentCards.map(({ label, value, icon: Icon, to }) => (
            <Link
              key={label}
              to={to}
              className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow group"
            >
              <div className="flex items-center justify-between mb-3">
                <Icon className="w-8 h-8 text-[#C8922A] group-hover:text-[#B07E25]" />
                <span className="text-3xl font-bold text-[#1A3A5C]">{value}</span>
              </div>
              <p className="text-gray-600 text-sm">{label}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="font-semibold text-[#1A3A5C] mb-4">Quick Actions</h3>
        <div className="flex flex-wrap gap-3">
          {quickLinks.map(({ label, to }) => (
            <Link
              key={to}
              to={to}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#F9F8F6] text-[#1A3A5C] text-sm font-medium rounded-lg hover:bg-[#1A3A5C] hover:text-white transition-colors"
            >
              {label}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ))}
        </div>
      </div>

      {(accountStats?.total ?? 0) === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-amber-900 text-sm">
          No accounts found yet. Register a user on the site, then promote them to admin in the
          Supabase SQL editor:{' '}
          <code className="bg-amber-100 px-1 rounded">
            UPDATE profiles SET role = &apos;admin&apos; WHERE email = &apos;your@email.com&apos;;
          </code>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
