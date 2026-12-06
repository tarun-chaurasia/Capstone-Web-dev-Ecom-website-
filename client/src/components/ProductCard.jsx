import { Link } from 'react-router-dom';
import { money } from '../api';
import { useShop } from '../context/ShopContext';

export function ProductImage({ product, size = 'md' }) {
  if (product.image) return <img className={`pimg ${size}`} src={product.image} alt={product.name} loading="lazy" />;
  return <div className={`pimg ${size} placeholder`}>{product.category?.emoji || '🛍️'}</div>;
}

export function Stars({ value = 0, count }) {
  const full = Math.round(value);
  return (
    <span className="stars" title={`${value} out of 5`}>
      {'★'.repeat(full)}<span className="off">{'★'.repeat(5 - full)}</span>
      {count !== undefined && <small className="muted"> ({count})</small>}
    </span>
  );
}

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, inWishlist } = useShop();
  const off = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
  const out = product.stock < 1;
  return (
    <div className="card product">
      <button className={`heart ${inWishlist(product._id) ? 'on' : ''}`} onClick={() => toggleWishlist(product._id)} aria-label="Wishlist">
        {inWishlist(product._id) ? '♥' : '♡'}
      </button>
      {off > 0 && <span className="tag">{off}% OFF</span>}
      <Link to={`/products/${product._id}`}>
        <ProductImage product={product} />
        <div className="pbody">
          <small className="muted">{product.brand || product.category?.name}</small>
          <h3>{product.name}</h3>
          <Stars value={product.rating} count={product.numReviews} />
          <div className="price">
            <b>{money(product.price)}</b>
            {off > 0 && <s>{money(product.mrp)}</s>}
          </div>
        </div>
      </Link>
      <button className="btn block" disabled={out} onClick={() => addToCart(product._id)}>
        {out ? 'Out of stock' : product.stock <= 5 ? `Add to cart · only ${product.stock} left` : 'Add to cart'}
      </button>
    </div>
  );
}
