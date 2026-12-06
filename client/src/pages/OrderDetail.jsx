import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg, money } from '../api';
import { useToast } from '../context/ToastContext';
import { ProductImage } from '../components/ProductCard';
import { StatusBadge } from './Orders';

const STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { api.get(`/orders/${id}`).then((r) => setO(r.data)).catch((e) => setErr(errMsg(e))); }, [id]);

  const cancel = async () => {
    if (!confirm('Cancel this order?')) return;
    try { const { data } = await api.put(`/orders/${id}/cancel`); setO(data); toast('Order cancelled'); }
    catch (e) { toast(errMsg(e), 'err'); }
  };

  if (err) return <div className="center"><div className="alert err">{err}</div><Link to="/orders">Back to orders</Link></div>;
  if (!o) return <p className="center muted">Loading…</p>;
  const idx = STEPS.indexOf(o.status);
  const a = o.shippingAddress;

  return (
    <>
      <p className="crumbs"><Link to="/orders">My orders</Link> / #{o._id.slice(-8).toUpperCase()}</p>
      <div className="card">
        <div className="between">
          <h2 style={{ margin: 0 }}>Order #{o._id.slice(-8).toUpperCase()}</h2>
          <StatusBadge s={o.status} />
        </div>
        <small className="muted">Placed on {new Date(o.createdAt).toLocaleString()}</small>

        {o.status === 'Cancelled' ? (
          <div className="alert err" style={{ marginTop: 16 }}>This order was cancelled.</div>
        ) : (
          <ol className="tracker">
            {STEPS.map((s, i) => {
              const h = o.statusHistory.find((x) => x.status === s);
              return (
                <li key={s} className={i <= idx ? 'done' : ''}>
                  <span className="dot">{i <= idx ? '✓' : i + 1}</span>
                  <b>{s}</b>
                  <small className="muted">{h ? new Date(h.at).toLocaleDateString() : ''}</small>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="cart-layout" style={{ marginTop: 16 }}>
        <div>
          {o.items.map((i) => (
            <div className="card cart-row" key={i.product}>
              <ProductImage product={{ image: i.image, name: i.name }} size="sm" />
              <div className="grow"><Link to={`/products/${i.product}`}><b>{i.name}</b></Link><div className="muted">{money(i.price)} × {i.qty}</div></div>
              <b>{money(i.price * i.qty)}</b>
            </div>
          ))}
        </div>
        <aside className="card summary">
          <h3>Delivery address</h3>
          <p>{a.fullName}<br />{a.line1}, {a.city}, {a.state} – {a.pincode}<br />📞 {a.phone}</p>
          <p><b>Payment:</b> {o.paymentMethod} · {o.paymentStatus}</p>
          <div className="row"><span>Subtotal</span><span>{money(o.subtotal)}</span></div>
          {o.discount > 0 && <div className="row ok"><span>Discount ({o.couponCode})</span><span>− {money(o.discount)}</span></div>}
          <div className="row"><span>Delivery</span><span>{o.shipping ? money(o.shipping) : 'FREE'}</span></div>
          <div className="row total"><span>Total</span><span>{money(o.total)}</span></div>
          {['Placed', 'Confirmed'].includes(o.status) && <button className="btn danger block" onClick={cancel}>Cancel order</button>}
        </aside>
      </div>
    </>
  );
}
