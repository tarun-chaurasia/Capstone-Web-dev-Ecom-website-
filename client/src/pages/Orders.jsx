import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { money } from '../api';

export const StatusBadge = ({ s }) => <span className={`status ${s}`}>{s}</span>;

export default function Orders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api.get('/orders/mine').then((r) => setOrders(r.data)).catch(() => setOrders([])); }, []);

  if (!orders) return <p className="center muted">Loading…</p>;
  if (!orders.length) return <div className="center empty"><h2>No orders yet</h2><Link className="btn" to="/products">Start shopping</Link></div>;

  return (
    <>
      <h1>My orders</h1>
      {orders.map((o) => (
        <Link to={`/orders/${o._id}`} className="card order-row" key={o._id}>
          <div>
            <b>#{o._id.slice(-8).toUpperCase()}</b>
            <div className="muted">{new Date(o.createdAt).toLocaleString()}</div>
            <small>{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</small>
          </div>
          <div className="right">
            <StatusBadge s={o.status} />
            <b>{money(o.total)}</b>
          </div>
        </Link>
      ))}
    </>
  );
}
