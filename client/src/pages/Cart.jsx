import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg, money } from '../api';
import { ProductImage } from '../components/ProductCard';
import { useShop } from '../context/ShopContext';

export const FREE_SHIPPING_ABOVE = 999;
export const SHIPPING_FEE = 49;

export default function Cart() {
  const { cart, updateQty, removeFromCart, subtotal } = useShop();
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [msg, setMsg] = useState('');

  const apply = async () => {
    setMsg('');
    try {
      const { data } = await api.post('/coupons/validate', { code, subtotal });
      setCoupon(data);
      setMsg(`Coupon ${data.code} applied: you save ${money(data.discount)}`);
    } catch (e) { setCoupon(null); setMsg(errMsg(e)); }
  };

  const discount = coupon ? coupon.discount : 0;
  const shipping = subtotal - discount >= FREE_SHIPPING_ABOVE || cart.length === 0 ? 0 : SHIPPING_FEE;
  const total = subtotal - discount + shipping;

  if (cart.length === 0)
    return <div className="center empty"><h2>🛒 Your cart is empty</h2><Link className="btn" to="/products">Browse products</Link></div>;

  return (
    <>
      <h1>Shopping cart</h1>
      <div className="cart-layout">
        <div>
          {cart.map(({ product: p, qty }) => (
            <div className="card cart-row" key={p._id}>
              <ProductImage product={p} size="sm" />
              <div className="grow">
                <Link to={`/products/${p._id}`}><b>{p.name}</b></Link>
                <div className="muted">{money(p.price)} each</div>
                {p.stock < qty && <div className="bad">Only {p.stock} left in stock</div>}
              </div>
              <div className="qty">
                <button disabled={qty <= 1} onClick={() => updateQty(p._id, qty - 1)}>−</button>
                <span>{qty}</span>
                <button disabled={qty >= p.stock} onClick={() => updateQty(p._id, qty + 1)}>+</button>
              </div>
              <b className="line-total">{money(p.price * qty)}</b>
              <button className="icon-btn" onClick={() => removeFromCart(p._id)} aria-label="Remove">🗑</button>
            </div>
          ))}
        </div>

        <aside className="card summary">
          <h3>Order summary</h3>
          <div className="coupon">
            <input placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
            <button className="btn small" onClick={apply} disabled={!code}>Apply</button>
          </div>
          {msg && <small className={coupon ? 'ok' : 'bad'}>{msg}</small>}
          <div className="row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          {discount > 0 && <div className="row ok"><span>Discount</span><span>− {money(discount)}</span></div>}
          <div className="row"><span>Delivery</span><span>{shipping ? money(shipping) : 'FREE'}</span></div>
          <div className="row total"><span>Total</span><span>{money(total)}</span></div>
          <button className="btn block" onClick={() => nav('/checkout', { state: { couponCode: coupon?.code } })}>Proceed to checkout</button>
        </aside>
      </div>
    </>
  );
}
