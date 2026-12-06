import { useEffect, useState } from 'react';
import api, { errMsg, money } from '../../api';
import { useToast } from '../../context/ToastContext';

const empty = { name: '', brand: '', description: '', price: '', mrp: '', stock: '', category: '', image: '' };

export default function AdminProducts() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [cats, setCats] = useState([]);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null); // null = closed, object = open
  const [errors, setErrors] = useState({});

  const load = () => api.get('/products?limit=60' + (q ? `&q=${encodeURIComponent(q)}` : '')).then((r) => setItems(r.data.items));
  useEffect(() => { api.get('/categories').then((r) => setCats(r.data)); }, []);
  useEffect(() => { load(); }, [q]);

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Name is required (min 2 chars)';
    if (form.price === '' || +form.price < 0) e.price = 'Enter a valid price';
    if (form.mrp !== '' && +form.mrp < +form.price) e.mrp = 'MRP should not be less than price';
    if (form.stock === '' || +form.stock < 0 || !Number.isInteger(+form.stock)) e.stock = 'Stock must be a whole number ≥ 0';
    if (!form.category) e.category = 'Choose a category';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const save = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const body = { ...form, price: +form.price, stock: +form.stock, mrp: form.mrp === '' ? undefined : +form.mrp };
    try {
      if (form._id) await api.put(`/products/${form._id}`, body);
      else await api.post('/products', body);
      toast(form._id ? 'Product updated' : 'Product created');
      setForm(null); load();
    } catch (err) { toast(errMsg(err), 'err'); }
  };

  const del = async (p) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try { await api.delete(`/products/${p._id}`); toast('Product deleted'); load(); } catch (e) { toast(errMsg(e), 'err'); }
  };

  const edit = (p) => { setErrors({}); setForm({ ...empty, ...p, category: p.category?._id || '', mrp: p.mrp ?? '' }); };
  const inp = (k, label, props = {}) => (
    <label className={errors[k] ? 'has-err' : ''}>{label}
      <input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} {...props} />
      {errors[k] && <small className="bad">{errors[k]}</small>}
    </label>
  );

  return (
    <>
      <div className="between">
        <h1>Products</h1>
        <div className="row-gap">
          <input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn" onClick={() => { setErrors({}); setForm({ ...empty }); }}>+ Add product</button>
        </div>
      </div>

      {form && (
        <div className="modal-bg" onClick={() => setForm(null)}>
          <form className="card form modal" onClick={(e) => e.stopPropagation()} onSubmit={save} noValidate>
            <h3>{form._id ? 'Edit product' : 'New product'}</h3>
            {inp('name', 'Name')}
            {inp('brand', 'Brand')}
            <label>Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <div className="two">{inp('price', 'Price (₹)', { type: 'number' })}{inp('mrp', 'MRP (₹)', { type: 'number' })}</div>
            <div className="two">
              {inp('stock', 'Stock', { type: 'number' })}
              <label className={errors.category ? 'has-err' : ''}>Category
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="">Select…</option>
                  {cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
                {errors.category && <small className="bad">{errors.category}</small>}
              </label>
            </div>
            {inp('image', 'Image URL (optional)')}
            <div className="row-gap"><button className="btn">Save</button><button type="button" className="btn ghost" onClick={() => setForm(null)}>Cancel</button></div>
          </form>
        </div>
      )}

      <div className="table-wrap card">
        <table>
          <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Sold</th><th></th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p._id}>
                <td><b>{p.name}</b><br /><small className="muted">{p.brand}</small></td>
                <td>{p.category?.name}</td>
                <td>{money(p.price)}</td>
                <td className={p.stock <= 5 ? 'bad' : ''}>{p.stock}</td>
                <td>{p.sold}</td>
                <td className="actions"><button className="btn small ghost" onClick={() => edit(p)}>Edit</button><button className="btn small danger" onClick={() => del(p)}>Delete</button></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan="6" className="center muted">No products found</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
