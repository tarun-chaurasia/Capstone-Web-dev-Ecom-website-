import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';

const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function AuthForm({ mode }) {
  const isReg = mode === 'register';
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverErr, setServerErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (isReg && f.name.trim().length < 2) er.name = 'Name must be at least 2 characters';
    if (!emailOk(f.email)) er.email = 'Enter a valid email';
    if (f.password.length < 6) er.password = 'Password must be at least 6 characters';
    if (isReg && f.password !== f.confirm) er.confirm = 'Passwords do not match';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true); setServerErr('');
    try {
      const u = isReg ? await register(f.name.trim(), f.email, f.password) : await login(f.email, f.password);
      nav(state?.from || (u.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) { setServerErr(errMsg(err)); setBusy(false); }
  };

  const field = (name, label, type = 'text') => (
    <label className={errors[name] ? 'has-err' : ''}>{label}
      <input type={type} value={f[name]} onChange={(e) => setF({ ...f, [name]: e.target.value })} autoComplete={name === 'password' ? (isReg ? 'new-password' : 'current-password') : name} />
      {errors[name] && <small className="bad">{errors[name]}</small>}
    </label>
  );

  return (
    <form className="card form auth" onSubmit={submit} noValidate>
      <h2>{isReg ? 'Create your account' : 'Welcome back'}</h2>
      {serverErr && <div className="alert err">{serverErr}</div>}
      {isReg && field('name', 'Full name')}
      {field('email', 'Email', 'email')}
      {field('password', 'Password', 'password')}
      {isReg && field('confirm', 'Confirm password', 'password')}
      <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : isReg ? 'Sign up' : 'Login'}</button>
      <p className="muted center">
        {isReg ? <>Already have an account? <Link to="/login">Login</Link></> : <>New here? <Link to="/register">Create account</Link></>}
      </p>
      {!isReg && <small className="muted center">Demo: user@shopsphere.com / user123 · admin@shopsphere.com / admin123</small>}
    </form>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
