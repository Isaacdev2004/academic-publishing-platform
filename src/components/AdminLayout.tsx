import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ArrowLeft,
  Shield,
  BookOpen,
  Library,
  Newspaper,
  FileText,
  GraduationCap,
  UsersRound,
  Mail,
  ShoppingBag,
  Settings,
  Landmark,
} from 'lucide-react';

const adminNavItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/accounts', label: 'Accounts', icon: Users, end: false },
  { to: '/admin/journals', label: 'Journals', icon: BookOpen, end: false },
  { to: '/admin/books', label: 'Books', icon: Library, end: false },
  { to: '/admin/news', label: 'News', icon: Newspaper, end: false },
  { to: '/admin/submissions', label: 'Submissions', icon: FileText, end: false },
  { to: '/admin/training', label: 'Training', icon: GraduationCap, end: false },
  { to: '/admin/team', label: 'Team', icon: UsersRound, end: false },
  { to: '/admin/contacts', label: 'Contacts', icon: Mail, end: false },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, end: false },
  { to: '/admin/payments', label: 'Payment receipts', icon: Landmark, end: false },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: false },
];

const AdminLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F9F8F6]">
      <div className="bg-[#1A3A5C] text-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#C8922A] rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-['Playfair_Display'] text-2xl font-bold">Admin Panel</h1>
                <p className="text-gray-300 text-sm">Manage accounts, content, and submissions</p>
              </div>
            </div>
            <NavLink
              to="/dashboard"
              className="flex items-center gap-2 px-4 py-2 text-sm border border-white/30 rounded hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Site
            </NavLink>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid lg:grid-cols-[240px_1fr] gap-8">
          <aside className="bg-white rounded-lg shadow-sm p-4 h-fit">
            <nav className="space-y-1">
              {adminNavItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#1A3A5C] text-white'
                        : 'text-[#1A3A5C] hover:bg-[#F9F8F6]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </aside>

          <main className="min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
