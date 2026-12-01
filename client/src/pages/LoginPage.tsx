import { useState, type FormEvent } from 'react';
import { useDispatch } from 'react-redux';
import { Link, Navigate } from 'react-router';
import ErrorText from '../components/ErrorText';
import { useAuth } from '../hooks';
import { useLoginMutation } from '../store/api';
import { loggedIn } from '../store/authSlice';

export default function LoginPage() {
  const dispatch = useDispatch();
  const { token } = useAuth();
  const [login, { isLoading, error }] = useLoginMutation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (token) return <Navigate to="/" replace />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = await login({ email, password });
    if (result.data) dispatch(loggedIn(result.data));
  }

  return (
    <form className="card narrow" onSubmit={onSubmit}>
      <h1>Log in</h1>
      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required data-cy="email" />
      </label>
      <label>
        Password
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required data-cy="password" />
      </label>
      <ErrorText error={error} />
      <button type="submit" disabled={isLoading} data-cy="submit">
        {isLoading ? 'Logging in…' : 'Log in'}
      </button>
      <p className="muted">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </form>
  );
}
