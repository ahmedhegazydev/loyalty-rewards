import { configureStore } from '@reduxjs/toolkit';
import { api } from './api';
import { authReducer, loggedOut, saveAuth } from './authSlice';

export const store = configureStore({
  reducer: { auth: authReducer, [api.reducerPath]: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});

// Keep the login across page reloads.
store.subscribe(() => saveAuth(store.getState().auth));

// Clear cached data of the previous user on logout.
export function logout() {
  store.dispatch(loggedOut());
  store.dispatch(api.util.resetApiState());
}

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
