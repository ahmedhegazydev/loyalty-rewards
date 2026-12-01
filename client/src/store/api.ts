import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  AddReceiptResponse,
  AdminUser,
  AuthResponse,
  Coupon,
  Me,
  Rules,
  Transaction,
} from '../types';
import { loggedOut } from './authSlice';
import type { RootState } from './index';

const baseQuery = fetchBaseQuery({
  baseUrl: `${import.meta.env.VITE_API_URL ?? 'http://localhost:4000'}/api`,
  // Attach the JWT to every request.
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

// RTK Query: each endpoint gets a generated hook with loading/error/caching built in.
// Tags tell it which cached data to refetch after a change (e.g. new receipt → refetch Me).
export const api = createApi({
  reducerPath: 'api',
  baseQuery: async (args, store, extra) => {
    const result = await baseQuery(args, store, extra);
    // An expired token: log out instead of showing broken pages.
    if (result.error?.status === 401 && (store.getState() as RootState).auth.token) store.dispatch(loggedOut());
    return result;
  },
  tagTypes: ['Me', 'Transactions', 'Coupons', 'Users', 'Settings'],
  endpoints: (build) => ({
    register: build.mutation<AuthResponse, { name: string; email: string; password: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    login: build.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    me: build.query<Me, void>({ query: () => '/me', providesTags: ['Me'] }),
    transactions: build.query<Transaction[], void>({ query: () => '/transactions', providesTags: ['Transactions'] }),
    coupons: build.query<Coupon[], void>({ query: () => '/coupons', providesTags: ['Coupons'] }),
    addReceipt: build.mutation<AddReceiptResponse, { receiptNumber: string; amount: number }>({
      query: (body) => ({ url: '/transactions', method: 'POST', body }),
      invalidatesTags: ['Me', 'Transactions', 'Coupons'],
    }),
    adminUsers: build.query<AdminUser[], void>({ query: () => '/admin/users', providesTags: ['Users'] }),
    adminSettings: build.query<Rules, void>({ query: () => '/admin/settings', providesTags: ['Settings'] }),
    updateSettings: build.mutation<Rules, Rules>({
      query: (body) => ({ url: '/admin/settings', method: 'PUT', body }),
      invalidatesTags: ['Settings', 'Me'],
    }),
    redeemCoupon: build.mutation<Coupon, { code: string }>({
      query: (body) => ({ url: '/admin/coupons/redeem', method: 'POST', body }),
      invalidatesTags: ['Users', 'Coupons'],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useMeQuery,
  useTransactionsQuery,
  useCouponsQuery,
  useAddReceiptMutation,
  useAdminUsersQuery,
  useAdminSettingsQuery,
  useUpdateSettingsMutation,
  useRedeemCouponMutation,
} = api;

// Turns an RTK Query error into a message for the user.
export function errorMessage(error: unknown): string | null {
  if (!error) return null;
  if (typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { error?: string; details?: string[] } }).data;
    if (data?.details?.length) return data.details.join(', ');
    if (data?.error) return data.error;
  }
  return 'Could not reach the server. Try again.';
}
