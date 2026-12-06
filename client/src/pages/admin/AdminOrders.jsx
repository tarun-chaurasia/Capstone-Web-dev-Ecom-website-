import { Fragment, useEffect, useState } from 'react';
import api, { errMsg, money } from '../../api';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../Orders';

const FLOW = { Placed: ['Confirmed', 'Cancelled'], Confirmed: ['Shipped', 'Cancelled'], Shipped: ['Delivered', 'Cancelled'] };

export default function AdminOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(null);

  const load = () => api.get('/orders' + (status ? `?status=${status}` : '')).then((r) => setOrders(r.data));
  useEffect(() => { load(); }, [status]);

  const update = async (id, s) => {
    if (s === 'Cancelled' && !confirm('Cancel this order? Stock will be restored.')) return;
    try { await api.put(`/orders/${id}/status`, { status: s }); toast(`Order marked ${s}`); load(); } catch (e) { toast(errMsg(e), 'err'); }
  };

  return (
    <>
      <div className="between">
        <h1>Orders</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="table-wrap card">
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <Fragment key={o._id}>
                <tr>
                  <td><button className="link" onClick={() => setOpen(open === o._id ? null : o._id)}>#{o._id.slice(-8).toUpperCase()}</button><br /><small className="muted">{new Date(o.createdAt).toLocaleDateString()}</small></td>
                  <td>{o.user?.name}<br /><small className="muted">{o.user?.email}</small></td>
                  <td>{money(o.total)}</td>
                  <td>{o.paymentMethod}<br /><small className="muted">{o.paymentStatus}</small></td>
                  <td><StatusBadge s={o.status} /></td>
                  <td>
                    {FLOW[o.status] ? (
                      <select value="" onChange={(e) => e.target.value && update(o._id, e.target.value)}>
                        <option value="">Update…</option>
                        {FLOW[o.status].map((s) => <option key={s}>{s}</option>)}
                      </select>
                    ) : <small className="muted">—</small>}
                  </td>
                </tr>
                {open === o._id && (
                  <tr key={o._id + 'd'} className="detail-row"><td colSpan="6">
                    {o.items.map((i) => <div key={i.product}>{i.name} × {i.qty} — {money(i.price * i.qty)}</div>)}
                    <small className="muted">Ship to: {o.shippingAddress.fullName}, {o.shippingAddress.line1}, {o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.pincode} · 📞 {o.shippingAddress.phone}</small>
                  </td></tr>
                )}
              </Fragment>
            ))}
            {orders.length === 0 && <tr><td colSpan="6" className="center muted">No orders</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
