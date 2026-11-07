import React, { useEffect, useState } from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { fetchUserDashboardData } from '../services/userService';
import { downloadResource } from '../services/storageService';
import { Download, BookOpen, FileText, ShoppingBag, Clock, CheckCircle, User, Book } from 'lucide-react';
import { formatNaira } from '../utils/currency';

interface DashboardDownload {
  id: string;
  title: string;
  date: string;
  type: string;
  resourceId?: string;
}

interface DashboardManuscript {
  id: string;
  title: string;
  status: string;
  submittedDate: string;
}

interface DashboardOrder {
  id: string;
  title: string;
  date: string;
  price: number;
  status: string;
}

const DashboardPage: React.FC = () => {
  const location = useLocation();
  const adminAccessDenied = (location.state as { adminAccessDenied?: boolean } | null)?.adminAccessDenied;
  const { user, isAuthenticated, isLoading } = useAuth();
  const { items } = useCart();
  const [downloads, setDownloads] = useState<DashboardDownload[]>([]);
  const [manuscripts, setManuscripts] = useState<DashboardManuscript[]>([]);
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!user) return;

    fetchUserDashboardData(user.id)
      .then((data) => {
        setDownloads(
          data.downloads.map((d) => ({
            id: d.id as string,
            title: d.title as string,
            date: new Date(d.downloaded_at as string).toLocaleDateString(),
            type: d.resource_type as string,
            resourceId: (d.resource_id as string | null) ?? undefined,
          }))
        );

        setManuscripts(
          data.manuscripts.map((m) => ({
            id: m.id as string,
            title: m.title as string,
            status: m.status as string,
            submittedDate: new Date(m.submitted_date as string).toLocaleDateString(),
          }))
        );

        setOrders(
          data.orders.map((order) => {
            const orderItems = (order.order_items as Array<Record<string, unknown>>) ?? [];
            const firstItem = orderItems[0];
            const bookData = firstItem?.books as { title?: string } | undefined;
            return {
              id: order.id as string,
              title: bookData?.title ?? 'Book purchase',
              date: new Date(order.created_at as string).toLocaleDateString(),
              price: Number(order.total_amount),
              status: order.status as string,
            };
          })
        );
      })
      .catch(console.error)
      .finally(() => setLoadingData(false));
  }, [user]);

  if (isLoading || loadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1A3A5C]"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'reviewing':
        return 'Under Review';
      case 'accepted':
        return 'Accepted';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Pending';
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6]">
      {/* Header */}
      <section className="bg-[#1A3A5C] text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-[#C8922A] rounded-full flex items-center justify-center">
              <User className="w-8 h-8" />
            </div>
            <div>
              <h1 className="font-['Playfair_Display'] text-2xl font-bold">Welcome, {user?.name}</h1>
              <p className="text-gray-300 capitalize">{user?.role} • {user?.institution}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {adminAccessDenied && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-sm">
            You don&apos;t have admin access. If you were recently promoted, sign out and sign in again. Otherwise contact a platform administrator.
          </div>
        )}
        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <Download className="w-8 h-8 text-[#C8922A]" />
              <span className="text-2xl font-bold text-[#1A3A5C]">{downloads.length}</span>
            </div>
            <p className="text-gray-600 text-sm">Downloads</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <BookOpen className="w-8 h-8 text-[#C8922A]" />
              <span className="text-2xl font-bold text-[#1A3A5C]">{items.length}</span>
            </div>
            <p className="text-gray-600 text-sm">Items in Cart</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <FileText className="w-8 h-8 text-[#C8922A]" />
              <span className="text-2xl font-bold text-[#1A3A5C]">{manuscripts.length}</span>
            </div>
            <p className="text-gray-600 text-sm">Manuscripts</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <ShoppingBag className="w-8 h-8 text-[#C8922A]" />
              <span className="text-2xl font-bold text-[#1A3A5C]">{orders.length}</span>
            </div>
            <p className="text-gray-600 text-sm">Orders</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Recent Downloads */}
            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6 border-b">
                <h2 className="font-['Playfair_Display'] text-xl font-bold text-[#1A3A5C] flex items-center">
                  <Download className="w-5 h-5 mr-2 text-[#C8922A]" />
                  Recent Downloads
                </h2>
              </div>
              <div className="divide-y">
                {downloads.length > 0 ? downloads.map(item => (
                  <div key={item.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center">
                      <Book className="w-8 h-8 text-gray-400 mr-3" />
                      <div>
                        <p className="font-medium text-[#1A3A5C]">{item.title}</p>
                        <p className="text-sm text-gray-500">{item.date}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!item.resourceId) {
                          alert('Download not available for this item.');
                          return;
                        }
                        try {
                          await downloadResource(
                            item.type === 'book' ? 'book' : 'article',
                            item.resourceId
                          );
                        } catch {
                          alert('Download not available yet. The file may need to be uploaded in admin.');
                        }
                      }}
                      className="px-4 py-2 bg-[#1A3A5C] text-white text-sm rounded hover:bg-[#152C47] transition-colors"
                    >
                      Download Again
                    </button>
                  </div>
                )) : (
                  <p className="p-6 text-gray-500 text-center">No downloads yet. Browse journals to get started.</p>
                )}
              </div>
            </div>

            {/* Manuscripts (for Authors) */}
            {(user?.role === 'author' || user?.role === 'admin') && (
              <div className="bg-white rounded-lg shadow-sm">
                <div className="p-6 border-b">
                  <h2 className="font-['Playfair_Display'] text-xl font-bold text-[#1A3A5C] flex items-center">
                    <FileText className="w-5 h-5 mr-2 text-[#C8922A]" />
                    My Manuscripts
                  </h2>
                </div>
                <div className="divide-y">
                  {manuscripts.length > 0 ? manuscripts.map(ms => (
                    <div key={ms.id} className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-[#1A3A5C]">{ms.title}</p>
                          <p className="text-sm text-gray-500">Submitted: {ms.submittedDate}</p>
                        </div>
                        <span className="flex items-center px-3 py-1 bg-yellow-100 text-yellow-800 text-sm rounded">
                          <Clock className="w-4 h-4 mr-1" />
                          {getStatusLabel(ms.status)}
                        </span>
                      </div>
                    </div>
                  )) : (
                    <p className="p-6 text-gray-500 text-center">No manuscripts submitted yet.</p>
                  )}
                </div>
                <div className="p-4 bg-gray-50">
                  <Link
                    to="/submissions"
                    className="text-[#C8922A] font-medium hover:text-[#B07E25]"
                  >
                    + Submit New Manuscript
                  </Link>
                </div>
              </div>
            )}

            {/* Order History */}
            <div className="bg-white rounded-lg shadow-sm">
              <div className="p-6 border-b">
                <h2 className="font-['Playfair_Display'] text-xl font-bold text-[#1A3A5C] flex items-center">
                  <ShoppingBag className="w-5 h-5 mr-2 text-[#C8922A]" />
                  Order History
                </h2>
              </div>
              <div className="divide-y">
                {orders.length > 0 ? orders.map(order => (
                  <div key={order.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-[#F9F8F6] rounded flex items-center justify-center mr-3">
                        <Book className="w-6 h-6 text-[#C8922A]" />
                      </div>
                      <div>
                        <p className="font-medium text-[#1A3A5C]">{order.title}</p>
                        <p className="text-sm text-gray-500">Order #{order.id} • {order.date}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#1A3A5C]">{formatNaira(order.price)}</p>
                      <span className="flex items-center text-green-600 text-sm">
                        <CheckCircle className="w-4 h-4 mr-1" />
                        {order.status}
                      </span>
                    </div>
                  </div>
                )) : (
                  <p className="p-6 text-gray-500 text-center">No orders yet. Visit the bookshop to make a purchase.</p>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Profile Summary */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-semibold text-[#1A3A5C] mb-4">Profile Summary</h3>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-gray-500">Full Name</dt>
                  <dd className="font-medium text-[#1A3A5C]">{user?.name}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">Email</dt>
                  <dd className="font-medium text-[#1A3A5C]">{user?.email}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">Institution</dt>
                  <dd className="font-medium text-[#1A3A5C]">{user?.institution}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">Member Since</dt>
                  <dd className="font-medium text-[#1A3A5C]">
                    {new Date(user?.createdAt || '').toLocaleDateString()}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-semibold text-[#1A3A5C] mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link
                  to="/journals"
                  className="block px-4 py-2 bg-[#F9F8F6] text-[#1A3A5C] rounded hover:bg-[#1A3A5C] hover:text-white transition-colors"
                >
                  Browse Journals
                </Link>
                <Link
                  to="/books"
                  className="block px-4 py-2 bg-[#F9F8F6] text-[#1A3A5C] rounded hover:bg-[#1A3A5C] hover:text-white transition-colors"
                >
                  Bookshop
                </Link>
                <Link
                  to="/training"
                  className="block px-4 py-2 bg-[#F9F8F6] text-[#1A3A5C] rounded hover:bg-[#1A3A5C] hover:text-white transition-colors"
                >
                  Training Resources
                </Link>
                <Link
                  to="/contact"
                  className="block px-4 py-2 bg-[#F9F8F6] text-[#1A3A5C] rounded hover:bg-[#1A3A5C] hover:text-white transition-colors"
                >
                  Contact Support
                </Link>
              </div>
            </div>

            {/* Cart Preview */}
            {items.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="font-semibold text-[#1A3A5C] mb-4">Your Cart ({items.length})</h3>
                <div className="space-y-3 mb-4">
                  {items.map(item => (
                    <div key={item.book.id} className="flex items-center gap-3">
                      <img
                        src={item.book.coverImage}
                        alt={item.book.title}
                        className="w-12 h-16 object-cover rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#1A3A5C] truncate">{item.book.title}</p>
                        <p className="text-sm text-[#C8922A]">{formatNaira(item.book.price)}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Link
                  to="/checkout"
                  className="block w-full py-2 text-center bg-[#C8922A] text-white font-medium rounded hover:bg-[#B07E25] transition-colors"
                >
                  View Cart & Checkout
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
