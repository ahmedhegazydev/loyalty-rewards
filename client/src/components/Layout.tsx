import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../hooks';
import { logout } from '../store';

export default function Layout() {
  const { user } = useAuth();
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          ★ Loyalty Rewards
        </Link>
        {user && (
          <nav>
            <NavLink to="/" end>
              My points
            </NavLink>
            {user.role === 'ADMIN' && <NavLink to="/admin">Admin</NavLink>}
            <button type="button" className="link" onClick={logout} data-cy="logout">
              Log out
            </button>
          </nav>
        )}
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
