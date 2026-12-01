import { describe, expect, it } from 'vitest';
import { authReducer, loggedIn, loggedOut } from './authSlice';

const user = { id: 1, email: 'sara@example.com', name: 'Sara', role: 'CUSTOMER' as const, points: 0 };

describe('authSlice', () => {
  it('stores the token and user on login', () => {
    const state = authReducer({ token: null, user: null }, loggedIn({ token: 'abc', user }));
    expect(state).toEqual({ token: 'abc', user });
  });

  it('clears everything on logout', () => {
    expect(authReducer({ token: 'abc', user }, loggedOut())).toEqual({ token: null, user: null });
  });
});
