import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import ProductCard from '../components/ProductCard';

export default function Home() {
  const [cats, setCats] = useState([]);
  const [popular, setPopular] = useState([]);
  const [fresh, setFresh] = useState([]);

  useEffect(() => {
    api.get('/categories').then((r) => setCats(r.data)).catch(() => {});
    api.get('/products?sort=popular&limit=4').then((r) => setPopular(r.data.items)).catch(() => {});
    api.get('/products?sort=new&limit=8').then((r) => setFresh(r.data.items)).catch(() => {});
  }, []);

  return (
    <>
      <section className="hero">
        <div>
          <h1>Everything you need,<br />delivered to your door.</h1>
          <p>Electronics, fashion, home essentials and more at honest prices. Use code <b>WELCOME10</b> for 10% off your first order.</p>
          <Link to="/products" className="btn big">Start shopping</Link>
        </div>
        <div className="hero-art" aria-hidden>🛒</div>
      </section>

      <h2 className="section-title">Shop by category</h2>
      <div className="cat-grid">
        {cats.map((c) => (
          <Link key={c._id} to={`/products?category=${c._id}`} className="cat-tile">
            <span>{c.emoji}</span>{c.name}
          </Link>
        ))}
      </div>

      {popular.length > 0 && (
        <>
          <h2 className="section-title">Best sellers</h2>
          <div className="grid">{popular.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </>
      )}

      <h2 className="section-title">New arrivals</h2>
      <div className="grid">{fresh.map((p) => <ProductCard key={p._id} product={p} />)}</div>
      {fresh.length === 0 && <p className="muted center">No products yet. Run the seed script or add products from the admin panel.</p>}

      <div className="perks">
        <div>🚚<b>Free delivery</b><small>on orders above ₹999</small></div>
        <div>↩️<b>Easy cancellation</b><small>until your order ships</small></div>
        <div>🔒<b>Secure checkout</b><small>JWT protected accounts</small></div>
      </div>
    </>
  );
}
