import { useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [addr, setAddr] = useState({ fullName: '', phone: '', line1: '', city: '', state: '', pincode: '', ...(user.address || {}) });

  const save = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast('Name must be at least 2 characters', 'err');
    try {
      const { data } = await api.put('/auth/profile', { name, address: addr });
      setUser(data.user);
      toast('Profile updated');
    } catch (err) { toast(errMsg(err), 'err'); }
  };
  const set = (k) => (e) => setAddr({ ...addr, [k]: e.target.value });

  return (
    <form className="card form auth" onSubmit={save}>
      <h2>My profile</h2>
      <label>Email<input value={user.email} disabled /></label>
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <h3>Default delivery address</h3>
      <label>Full name<input value={addr.fullName} onChange={set('fullName')} /></label>
      <label>Phone<input value={addr.phone} onChange={set('phone')} maxLength={10} /></label>
      <label>Address<input value={addr.line1} onChange={set('line1')} /></label>
      <div className="two">
        <label>City<input value={addr.city} onChange={set('city')} /></label>
        <label>State<input value={addr.state} onChange={set('state')} /></label>
      </div>
      <label>Pincode<input value={addr.pincode} onChange={set('pincode')} maxLength={6} /></label>
      <button className="btn">Save changes</button>
    </form>
  );
}
