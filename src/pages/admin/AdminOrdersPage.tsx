import React, { useEffect, useMemo, useState } from 'react';
import { Search, Save } from 'lucide-react';
import {
  adminFetchOrders,
  adminUpdateOrderStatus,
  AdminOrder,
} from '../../services/adminContentService';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  AdminAlert,
  AdminModal,
  inputClassName,
  labelClassName,
} from '../../components/admin/AdminUi';

type OrderStatus = 'pending' | 'paid' | 'delivered' | 'cancelled';

const statusLabels: Record<OrderStatus, string> = {
  pending: 'Pending',
  paid: 'Paid',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const statusStyles: Record<OrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  paid: 'bg-blue-100 text-blue-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [viewing, setViewing] = useState<AdminOrder | null>(null);
  const [newStatus, setNewStatus] = useState<OrderStatus>('pending');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const loadOrders = async () => {
    setIsLoading(true);
    setError('');
    try {
      setOrders(await adminFetchOrders());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.userId.toLowerCase().includes(q) ||
        order.paymentMethod.toLowerCase().includes(q) ||
        order.items.some((item) => item.bookTitle.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [orders, searchQuery, statusFilter]);

  const openView = (order: AdminOrder) => {
    setViewing(order);
    setNewStatus((order.status as OrderStatus) || 'pending');
    setSaveError('');
  };

  const handleStatusUpdate = async () => {
    if (!viewing) return;
    setIsSaving(true);
    setSaveError('');
    try {
      await adminUpdateOrderStatus(viewing.id, newStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === viewing.id ? { ...o, status: newStatus } : o))
      );
      setViewing({ ...viewing, status: newStatus });
      setSuccessMessage('Order status updated.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setIsSaving(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);

  if (isLoading) return <LoadingSpinner message="Loading orders..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1A3A5C]">Orders</h2>
        <p className="text-gray-600 text-sm">View book orders and update their fulfillment status.</p>
      </div>

      <AdminAlert type="success" message={successMessage} />
      <AdminAlert type="error" message={error} />

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by order ID, user, payment method, or book..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${inputClassName} pl-10`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
          className={inputClassName}
        >
          <option value="all">All Statuses</option>
          {Object.entries(statusLabels).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F9F8F6] border-b">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Order ID</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Items</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Total</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Payment</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Status</th>
                <th className="text-left px-4 py-3 font-semibold text-[#1A3A5C]">Date</th>
                <th className="text-right px-4 py-3 font-semibold text-[#1A3A5C]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length > 0 ? (
                filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F9F8F6]/50">
                    <td className="px-4 py-3 font-mono text-xs text-[#1A3A5C]">{order.id.slice(0, 8)}…</td>
                    <td className="px-4 py-3 text-gray-600">{order.items.length} item(s)</td>
                    <td className="px-4 py-3 font-medium text-[#1A3A5C]">{formatCurrency(order.totalAmount)}</td>
                    <td className="px-4 py-3 text-gray-600 capitalize">{order.paymentMethod}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusStyles[order.status as OrderStatus] ?? 'bg-gray-100 text-gray-800'}`}>
                        {statusLabels[order.status as OrderStatus] ?? order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openView(order)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[#1A3A5C] border border-gray-300 rounded hover:bg-gray-50"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-500">No orders found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {viewing && (
        <AdminModal title="Order Details" onClose={() => setViewing(null)} wide>
          <AdminAlert type="error" message={saveError} />
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <dl className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-gray-500">Order ID</dt>
                <dd className="font-mono text-xs font-medium text-[#1A3A5C]">{viewing.id}</dd>
              </div>
              <div>
                <dt className="text-gray-500">User ID</dt>
                <dd className="font-mono text-xs font-medium text-[#1A3A5C]">{viewing.userId}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Total Amount</dt>
                <dd className="font-medium text-[#1A3A5C]">{formatCurrency(viewing.totalAmount)}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Payment Method</dt>
                <dd className="font-medium text-[#1A3A5C] capitalize">{viewing.paymentMethod}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Placed</dt>
                <dd className="font-medium text-[#1A3A5C]">{new Date(viewing.createdAt).toLocaleString()}</dd>
              </div>
            </dl>

            <div>
              <h4 className="text-sm font-semibold text-[#1A3A5C] mb-2">Order Items</h4>
              <div className="bg-[#F9F8F6] rounded-lg divide-y">
                {viewing.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between px-4 py-3 text-sm">
                    <span className="text-[#1A3A5C]">{item.bookTitle} × {item.quantity}</span>
                    <span className="text-gray-600">{formatCurrency(item.unitPrice * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t pt-4">
              <label className={labelClassName}>Order Status</label>
              <select
                className={inputClassName}
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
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

export default AdminOrdersPage;
