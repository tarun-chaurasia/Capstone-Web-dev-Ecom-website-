import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg, money } from '../api';
import { ProductImage, Stars } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';

export default function ProductDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const { addToCart, toggleWishlist, inWishlist } = useShop();
  const [p, setP] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [rv, setRv] = useState({ rating: 5, comment: '' });
  const [notFound, setNotFound] = useState(false);

  const load = () => {
    api.get(`/products/${id}`).then((r) => setP(r.data)).catch(() => setNotFound(true));
    api.get(`/products/${id}/reviews`).then((r) => setReviews(r.data)).catch(() => {});
  };
  useEffect(load, [id]);

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/products/${id}/reviews`, rv);
      toast('Review saved');
      setRv({ rating: 5, comment: '' });
      load();
    } catch (err) { toast(errMsg(err), 'err'); }
  };

  if (notFound) return <div className="center"><h2>Product not found</h2><Link to="/products">Back to shop</Link></div>;
  if (!p) return <p className="center muted">Loading…</p>;
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;

  return (
    <>
      <p className="crumbs"><Link to="/products">Shop</Link> / <Link to={`/products?category=${p.category?._id}`}>{p.category?.name}</Link> / {p.name}</p>
      <div className="detail card">
        <ProductImage product={p} size="lg" />
        <div>
          <small className="muted">{p.brand}</small>
          <h1>{p.name}</h1>
          <Stars value={p.rating} count={p.numReviews} />
          <div className="price big">
            <b>{money(p.price)}</b>{off > 0 && <><s>{money(p.mrp)}</s><span className="off">{off}% off</span></>}
          </div>
          <p>{p.description}</p>
          <p className={p.stock > 0 ? 'ok' : 'bad'}>
            {p.stock > 5 ? '● In stock' : p.stock > 0 ? `● Hurry! Only ${p.stock} left` : '● Out of stock'}
          </p>
          {p.stock > 0 && (
            <div className="qty-row">
              <div className="qty">
                <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
                <span>{qty}</span>
                <button onClick={() => setQty(Math.min(p.stock, qty + 1))}>+</button>
              </div>
              <button className="btn" onClick={() => addToCart(p._id, qty)}>Add to cart</button>
              <button className="btn dark" onClick={async () => { if (await addToCart(p._id, qty)) nav('/cart'); }}>Buy now</button>
            </div>
          )}
          <button className="btn ghost small" style={{ marginTop: 12 }} onClick={() => toggleWishlist(p._id)}>
            {inWishlist(p._id) ? '♥ In wishlist' : '♡ Add to wishlist'}
          </button>
        </div>
      </div>

      <h2 className="section-title">Customer reviews</h2>
      <div className="reviews">
        <div>
          {reviews.length === 0 && <p className="muted">No reviews yet. Be the first!</p>}
          {reviews.map((r) => (
            <div key={r._id} className="card review">
              <b>{r.userName}</b> <Stars value={r.rating} />
              <small className="muted"> · {new Date(r.createdAt).toLocaleDateString()}</small>
              <p>{r.comment}</p>
            </div>
          ))}
        </div>
        <form className="card form" onSubmit={submitReview}>
          <h3>Write a review</h3>
          {user ? (
            <>
              <label>Rating
                <select value={rv.rating} onChange={(e) => setRv({ ...rv, rating: e.target.value })}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
                </select>
              </label>
              <label>Comment
                <textarea rows="3" maxLength="500" value={rv.comment} onChange={(e) => setRv({ ...rv, comment: e.target.value })} />
              </label>
              <button className="btn">Submit review</button>
            </>
          ) : <p className="muted"><Link to="/login">Login</Link> to write a review.</p>}
        </form>
      </div>
    </>
  );
}
