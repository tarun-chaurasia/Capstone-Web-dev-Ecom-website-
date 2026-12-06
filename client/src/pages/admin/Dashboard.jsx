import { useEffect, useState } from 'react';
import api, { errMsg, money } from '../../api';

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/admin/stats').then((r) => setS(r.data)).catch((e) => setErr(errMsg(e))); }, []);

  if (err) return <div className="alert err">{err}</div>;
  if (!s) return <p className="muted">Loading…</p>;

  // build last-7-days series (fill days with no orders as 0)
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const hit = s.daily.find((x) => x._id === key);
    return { label: d.toLocaleDateString(undefined, { weekday: 'short' }), revenue: hit?.revenue || 0 };
  });
  const max = Math.max(...days.map((d) => d.revenue), 1);

  return (
    <>
      <h1>Dashboard</h1>
      <div className="stats">
        <div className="card stat"><small>Revenue</small><b>{money(s.revenue)}</b></div>
        <div className="card stat"><small>Orders</small><b>{s.orders}</b></div>
        <div className="card stat"><small>Products</small><b>{s.products}</b></div>
        <div className="card stat"><small>Customers</small><b>{s.users}</b></div>
      </div>

      <div className="two-col">
        <div className="card">
          <h3>Revenue – last 7 days</h3>
          <div className="bars">
            {days.map((d) => (
              <div key={d.label} className="bar-col" title={money(d.revenue)}>
                <span className="bar" style={{ height: `${(d.revenue / max) * 100}%` }} />
                <small>{d.label}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3>Orders by status</h3>
          {s.byStatus.length === 0 && <p className="muted">No orders yet.</p>}
          {s.byStatus.map((x) => <div className="row" key={x._id}><span className={`status ${x._id}`}>{x._id}</span><b>{x.count}</b></div>)}
        </div>
        <div className="card">
          <h3>⚠ Low stock</h3>
          {s.lowStock.length === 0 && <p className="muted">All good.</p>}
          {s.lowStock.map((p) => <div className="row" key={p._id}><span>{p.name}</span><b className={p.stock === 0 ? 'bad' : ''}>{p.stock}</b></div>)}
        </div>
        <div className="card">
          <h3>🔥 Top selling</h3>
          {s.topProducts.map((p) => <div className="row" key={p._id}><span>{p.name}</span><b>{p.sold} sold</b></div>)}
        </div>
      </div>
    </>
  );
}
