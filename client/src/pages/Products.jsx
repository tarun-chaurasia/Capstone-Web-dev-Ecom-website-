import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import ProductCard from '../components/ProductCard';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [cats, setCats] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [price, setPrice] = useState({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });

  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'new';
  const inStock = params.get('inStock') || '';
  const minRating = params.get('minRating') || '';
  const page = params.get('page') || '1';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';

  useEffect(() => { api.get('/categories').then((r) => setCats(r.data)).catch(() => {}); }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ q, category, sort, inStock, minRating, page, minPrice, maxPrice, limit: 12 });
    [...qs.keys()].forEach((k) => !qs.get(k) && qs.delete(k));
    api.get('/products?' + qs.toString())
      .then((r) => { setData(r.data); setError(''); })
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [q, category, sort, inStock, minRating, page, minPrice, maxPrice]);

  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '1', ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };
  const applyPrice = (e) => {
    e.preventDefault();
    if (price.min && price.max && Number(price.min) > Number(price.max)) return alert('Min price cannot be more than max price');
    set({ minPrice: price.min, maxPrice: price.max });
  };
  const clear = () => { setPrice({ min: '', max: '' }); setParams({}); };

  return (
    <div className="shop-layout">
      <aside className="filters card">
        <h3>Filters</h3>
        <h4>Category</h4>
        <label className="radio"><input type="radio" checked={!category} onChange={() => set({ category: '' })} /> All</label>
        {cats.map((c) => (
          <label className="radio" key={c._id}>
            <input type="radio" checked={category === c._id} onChange={() => set({ category: c._id })} /> {c.emoji} {c.name}
          </label>
        ))}
        <h4>Price (₹)</h4>
        <form className="price-form" onSubmit={applyPrice}>
          <input type="number" min="0" placeholder="Min" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
          <input type="number" min="0" placeholder="Max" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
          <button className="btn small">Go</button>
        </form>
        <h4>Rating</h4>
        <select value={minRating} onChange={(e) => set({ minRating: e.target.value })}>
          <option value="">Any</option>
          <option value="4">4★ & above</option>
          <option value="3">3★ & above</option>
        </select>
        <label className="radio" style={{ marginTop: 12 }}>
          <input type="checkbox" checked={inStock === 'true'} onChange={(e) => set({ inStock: e.target.checked ? 'true' : '' })} /> In stock only
        </label>
        <button className="btn ghost small block" style={{ marginTop: 12 }} onClick={clear}>Clear all</button>
      </aside>

      <section>
        <div className="toolbar">
          <div>
            <h2 style={{ margin: 0 }}>{q ? `Results for “${q}”` : 'All products'}</h2>
            <small className="muted">{data.total} item(s)</small>
          </div>
          <select value={sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Sort">
            <option value="new">Newest</option>
            <option value="popular">Popularity</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </div>

        {error && <div className="alert err">{error}</div>}
        {loading ? <p className="center muted">Loading…</p> : data.items.length === 0 ? (
          <div className="center muted empty">😕 No products match your filters.</div>
        ) : (
          <div className="grid">{data.items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        )}

        {data.pages > 1 && (
          <div className="pager">
            <button className="btn ghost small" disabled={+page <= 1} onClick={() => set({ page: String(+page - 1) })}>← Prev</button>
            <span>Page {data.page} of {data.pages}</span>
            <button className="btn ghost small" disabled={+page >= data.pages} onClick={() => set({ page: String(+page + 1) })}>Next →</button>
          </div>
        )}
      </section>
    </div>
  );
}
