import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse, User } from '../types';

const STORAGE_KEY = 'loyalty-auth';

export type AuthState = { token: string | null; user: User | null };

function loadAuth(): AuthState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved) as AuthState;
  } catch {
    // Storage blocked or corrupt: start logged out.
  }
  return { token: null, user: null };
}

export function saveAuth(state: AuthState) {
  try {
    if (state.token) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Not fatal: the user just logs in again next time.
  }
}

const authSlice = createSlice({
  name: 'auth',
  initialState: (typeof localStorage === 'undefined' ? { token: null, user: null } : loadAuth()) as AuthState,
  reducers: {
    loggedIn: (_state, action: PayloadAction<AuthResponse>) => ({
      token: action.payload.token,
      user: action.payload.user,
    }),
    loggedOut: () => ({ token: null, user: null }),
  },
});

export const { loggedIn, loggedOut } = authSlice.actions;
export const authReducer = authSlice.reducer;
