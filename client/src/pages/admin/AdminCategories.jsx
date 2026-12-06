import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api';
import { useToast } from '../../context/ToastContext';

export default function AdminCategories() {
  const toast = useToast();
  const [cats, setCats] = useState([]);
  const [f, setF] = useState({ name: '', emoji: '🛍️' });
  const [editId, setEditId] = useState(null);

  const load = () => api.get('/categories').then((r) => setCats(r.data));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return toast('Category name is required (min 2 chars)', 'err');
    try {
      if (editId) await api.put(`/categories/${editId}`, f); else await api.post('/categories', f);
      toast(editId ? 'Category updated' : 'Category added');
      setF({ name: '', emoji: '🛍️' }); setEditId(null); load();
    } catch (err) { toast(errMsg(err), 'err'); }
  };
  const del = async (c) => {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    try { await api.delete(`/categories/${c._id}`); toast('Deleted'); load(); } catch (e) { toast(errMsg(e), 'err'); }
  };

  return (
    <>
      <h1>Categories</h1>
      <form className="card row-gap" onSubmit={save} style={{ padding: 16, marginBottom: 16 }}>
        <input style={{ width: 70 }} value={f.emoji} onChange={(e) => setF({ ...f, emoji: e.target.value })} aria-label="Emoji" />
        <input className="grow" placeholder="Category name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <button className="btn">{editId ? 'Update' : 'Add'}</button>
        {editId && <button type="button" className="btn ghost" onClick={() => { setEditId(null); setF({ name: '', emoji: '🛍️' }); }}>Cancel</button>}
      </form>
      <div className="table-wrap card">
        <table>
          <thead><tr><th></th><th>Name</th><th></th></tr></thead>
          <tbody>
            {cats.map((c) => (
              <tr key={c._id}>
                <td style={{ fontSize: 24 }}>{c.emoji}</td><td>{c.name}</td>
                <td className="actions"><button className="btn small ghost" onClick={() => { setEditId(c._id); setF({ name: c.name, emoji: c.emoji }); }}>Edit</button><button className="btn small danger" onClick={() => del(c)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
