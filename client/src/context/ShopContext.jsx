import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const ShopCtx = createContext();
export const useShop = () => useContext(ShopCtx);

// Holds cart + wishlist so Navbar badges and product cards stay in sync
export function ShopProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  const refresh = useCallback(async () => {
    if (!user) { setCart([]); setWishlist([]); return; }
    try {
      const [c, w] = await Promise.all([api.get('/cart'), api.get('/wishlist')]);
      setCart(c.data);
      setWishlist(w.data);
    } catch { /* ignore */ }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const run = async (fn, okMsg) => {
    try {
      const r = await fn();
      if (okMsg) toast(okMsg);
      return r;
    } catch (e) {
      toast(errMsg(e), 'err');
      return null;
    }
  };

  const addToCart = async (productId, qty = 1) => {
    if (!user) { toast('Please login to add items to cart', 'err'); return false; }
    const r = await run(() => api.post('/cart', { productId, qty }), 'Added to cart');
    if (r) setCart(r.data);
    return !!r;
  };
  const updateQty = async (productId, qty) => {
    const r = await run(() => api.put(`/cart/${productId}`, { qty }));
    if (r) setCart(r.data);
  };
  const removeFromCart = async (productId) => {
    const r = await run(() => api.delete(`/cart/${productId}`), 'Removed from cart');
    if (r) setCart(r.data);
  };
  const toggleWishlist = async (productId) => {
    if (!user) { toast('Please login to use wishlist', 'err'); return; }
    const r = await run(() => api.post(`/wishlist/${productId}`));
    if (r) setWishlist(r.data);
  };

  const inWishlist = (id) => wishlist.some((p) => p._id === id);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = cart.reduce((s, i) => s + i.product.price * i.qty, 0);

  return (
    <ShopCtx.Provider
      value={{ cart, setCart, wishlist, addToCart, updateQty, removeFromCart, toggleWishlist, inWishlist, cartCount, subtotal, refresh }}
    >
      {children}
    </ShopCtx.Provider>
  );
}
