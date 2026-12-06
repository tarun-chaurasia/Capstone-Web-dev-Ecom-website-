import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <div className="admin-layout">
      <aside className="card admin-nav">
        <h3>Admin panel</h3>
        <NavLink end to="/admin">📊 Dashboard</NavLink>
        <NavLink to="/admin/products">📦 Products</NavLink>
        <NavLink to="/admin/categories">🗂 Categories</NavLink>
        <NavLink to="/admin/orders">🧾 Orders</NavLink>
        <NavLink to="/admin/coupons">🏷 Coupons</NavLink>
      </aside>
      <section><Outlet /></section>
    </div>
  );
}
