import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount, wishlist } = useShop();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);

  const search = (e) => {
    e.preventDefault();
    nav(`/products?q=${encodeURIComponent(q.trim())}`);
    setOpen(false);
  };

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="logo">🛍️ Shop<span>Sphere</span></Link>
        <form className="search" onSubmit={search}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for products, brands…" aria-label="Search" />
          <button type="submit">Search</button>
        </form>
        <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
        <nav className={`links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          <NavLink to="/products">Shop</NavLink>
          {user && <NavLink to="/wishlist">♡ Wishlist{wishlist.length > 0 && <b className="badge">{wishlist.length}</b>}</NavLink>}
          <NavLink to="/cart">🛒 Cart{cartCount > 0 && <b className="badge">{cartCount}</b>}</NavLink>
          {user && <NavLink to="/orders">Orders</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          {user ? (
            <>
              <NavLink to="/profile" className="hello">Hi, {user.name.split(' ')[0]}</NavLink>
              <button className="btn small ghost" onClick={() => { logout(); nav('/'); }}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <Link to="/register" className="btn small">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
