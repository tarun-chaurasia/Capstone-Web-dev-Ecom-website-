import { useEffect, useState } from 'react';
import api, { errMsg, money } from '../../api';
import { useToast } from '../../context/ToastContext';

const blank = { code: '', type: 'percent', value: '', minOrder: '', maxDiscount: '' };

export default function AdminCoupons() {
  const toast = useToast();
  const [list, setList] = useState([]);
  const [f, setF] = useState(blank);

  const load = () => api.get('/coupons').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    if (f.code.trim().length < 3) return toast('Code must be at least 3 characters', 'err');
    if (!(+f.value > 0)) return toast('Enter a discount value', 'err');
    if (f.type === 'percent' && +f.value > 100) return toast('Percent cannot exceed 100', 'err');
    try {
      await api.post('/coupons', { ...f, value: +f.value, minOrder: +f.minOrder || 0, maxDiscount: +f.maxDiscount || 0 });
      toast('Coupon created'); setF(blank); load();
    } catch (err) { toast(errMsg(err), 'err'); }
  };
  const toggle = async (c) => { await api.put(`/coupons/${c._id}`, { active: !c.active }); load(); };
  const del = async (c) => { if (confirm(`Delete ${c.code}?`)) { await api.delete(`/coupons/${c._id}`); load(); } };

  return (
    <>
      <h1>Coupons</h1>
      <form className="card row-gap wrap" onSubmit={add} style={{ padding: 16, marginBottom: 16 }}>
        <input placeholder="CODE" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
        <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="percent">% off</option><option value="flat">Flat ₹ off</option></select>
        <input type="number" placeholder="Value" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} />
        <input type="number" placeholder="Min order ₹" value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: e.target.value })} />
        <input type="number" placeholder="Max discount ₹" value={f.maxDiscount} onChange={(e) => setF({ ...f, maxDiscount: e.target.value })} />
        <button className="btn">Add coupon</button>
      </form>
      <div className="table-wrap card">
        <table>
          <thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c._id}>
                <td><b>{c.code}</b></td>
                <td>{c.type === 'percent' ? `${c.value}%${c.maxDiscount ? ` (max ${money(c.maxDiscount)})` : ''}` : money(c.value)}</td>
                <td>{money(c.minOrder)}</td>
                <td><span className={`status ${c.active ? 'Delivered' : 'Cancelled'}`}>{c.active ? 'Active' : 'Disabled'}</span></td>
                <td className="actions"><button className="btn small ghost" onClick={() => toggle(c)}>{c.active ? 'Disable' : 'Enable'}</button><button className="btn small danger" onClick={() => del(c)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
