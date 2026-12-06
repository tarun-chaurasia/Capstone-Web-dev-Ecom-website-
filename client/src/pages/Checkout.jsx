import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import api, { errMsg, money } from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import { FREE_SHIPPING_ABOVE, SHIPPING_FEE } from './Cart';

export default function Checkout() {
  const { user } = useAuth();
  const { cart, subtotal, refresh } = useShop();
  const { state } = useLocation();
  const nav = useNavigate();
  const toast = useToast();
  const [couponCode] = useState(state?.couponCode);
  const [addr, setAddr] = useState({ fullName: user.name, phone: '', line1: '', city: '', state: '', pincode: '', ...(user.address || {}) });
  const [pay, setPay] = useState('COD');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (cart.length === 0) return <Navigate to="/cart" replace />;

  const validate = () => {
    const e = {};
    if (addr.fullName.trim().length < 2) e.fullName = 'Enter your full name';
    if (!/^[6-9]\d{9}$/.test(addr.phone)) e.phone = 'Enter a valid 10-digit mobile number';
    if (addr.line1.trim().length < 5) e.line1 = 'Enter your full address';
    if (!addr.city.trim()) e.city = 'City is required';
    if (!addr.state.trim()) e.state = 'State is required';
    if (!/^\d{6}$/.test(addr.pincode)) e.pincode = 'Pincode must be 6 digits';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const place = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const { data } = await api.post('/orders', { shippingAddress: addr, paymentMethod: pay, couponCode });
      await refresh();
      toast('Order placed successfully 🎉');
      nav(`/orders/${data._id}`, { replace: true });
    } catch (e) { toast(errMsg(e), 'err'); setBusy(false); }
  };

  const f = (name, label, props = {}) => (
    <label className={errors[name] ? 'has-err' : ''}>{label}
      <input value={addr[name]} onChange={(e) => setAddr({ ...addr, [name]: e.target.value })} {...props} />
      {errors[name] && <small className="bad">{errors[name]}</small>}
    </label>
  );
  const shipping = subtotal >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;

  return (
    <>
      <h1>Checkout</h1>
      <form className="cart-layout" onSubmit={place} noValidate>
        <div>
          <div className="card form">
            <h3>Delivery address</h3>
            {f('fullName', 'Full name')}
            {f('phone', 'Mobile number', { maxLength: 10, inputMode: 'numeric' })}
            {f('line1', 'Address (house, street, area)')}
            <div className="two">{f('city', 'City')}{f('state', 'State')}</div>
            {f('pincode', 'Pincode', { maxLength: 6, inputMode: 'numeric' })}
          </div>
          <div className="card form" style={{ marginTop: 16 }}>
            <h3>Payment method</h3>
            {[['COD', 'Cash on delivery'], ['UPI', 'UPI (demo – no real payment)'], ['CARD', 'Credit / Debit card (demo – no real payment)']].map(([v, l]) => (
              <label className="radio" key={v}><input type="radio" checked={pay === v} onChange={() => setPay(v)} /> {l}</label>
            ))}
          </div>
        </div>
        <aside className="card summary">
          <h3>Your items</h3>
          {cart.map(({ product: p, qty }) => (
            <div className="row" key={p._id}><span>{p.name} × {qty}</span><span>{money(p.price * qty)}</span></div>
          ))}
          <div className="row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          {couponCode && <div className="row ok"><span>Coupon</span><span>{couponCode} (applied on server)</span></div>}
          <div className="row"><span>Delivery</span><span>{shipping ? money(shipping) : 'FREE'}</span></div>
          <small className="muted">Final amount is calculated securely by the server.</small>
          <button className="btn block" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
        </aside>
      </form>
    </>
  );
}
