import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useDispatch } from 'react-redux';
import { Link, Navigate } from 'react-router';
import ErrorText from '../components/ErrorText';
import { useAuth } from '../hooks';
import { useRegisterMutation } from '../store/api';
import { loggedIn } from '../store/authSlice';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const { token } = useAuth();
  const [register, { isLoading, error }] = useRegisterMutation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  if (token) return <Navigate to="/" replace />;

  const update = (field: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: e.target.value });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = await register(form);
    if (result.data) dispatch(loggedIn(result.data));
  }

  return (
    <form className="card narrow" onSubmit={onSubmit}>
      <h1>Create an account</h1>
      <label>
        Name
        <input value={form.name} onChange={update('name')} required data-cy="name" />
      </label>
      <label>
        Email
        <input type="email" value={form.email} onChange={update('email')} required data-cy="email" />
      </label>
      <label>
        Password <span className="muted">(at least 8 characters)</span>
        <input type="password" value={form.password} onChange={update('password')} minLength={8} required data-cy="password" />
      </label>
      <ErrorText error={error} />
      <button type="submit" disabled={isLoading} data-cy="submit">
        {isLoading ? 'Creating…' : 'Create account'}
      </button>
      <p className="muted">
        Have an account? <Link to="/login">Log in</Link>
      </p>
    </form>
  );
}
