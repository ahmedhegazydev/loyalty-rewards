import { useEffect, useState, type FormEvent } from 'react';
import ErrorText from '../components/ErrorText';
import {
  useAdminSettingsQuery,
  useAdminUsersQuery,
  useRedeemCouponMutation,
  useUpdateSettingsMutation,
} from '../store/api';
import type { Rules } from '../types';

export default function AdminPage() {
  const users = useAdminUsersQuery();
  const settings = useAdminSettingsQuery();
  const [updateSettings, update] = useUpdateSettingsMutation();
  const [redeemCoupon, redeem] = useRedeemCouponMutation();
  const [rules, setRules] = useState<Rules | null>(null);
  const [code, setCode] = useState('');

  // Fill the form once the current rules arrive.
  useEffect(() => {
    if (settings.data) setRules(settings.data);
  }, [settings.data]);

  const field = (name: keyof Rules, label: string) => (
    <label>
      {label}
      <input
        type="number"
        min="1"
        value={rules?.[name] ?? ''}
        onChange={(e) => rules && setRules({ ...rules, [name]: Number(e.target.value) })}
        required
        data-cy={name}
      />
    </label>
  );

  async function onSaveRules(event: FormEvent) {
    event.preventDefault();
    if (rules) await updateSettings(rules);
  }

  async function onRedeem(event: FormEvent) {
    event.preventDefault();
    const result = await redeemCoupon({ code });
    if (result.data) setCode('');
  }

  return (
    <div className="grid">
      <form className="card" onSubmit={onSaveRules}>
        <h2>Rules</h2>
        {field('amountPerPoint', 'EGP for 1 point')}
        {field('couponThreshold', 'Points for a coupon')}
        {field('discountPercent', 'Coupon discount (%)')}
        <ErrorText error={update.error} />
        {update.isSuccess && <p className="success">Rules saved.</p>}
        <button type="submit" disabled={!rules || update.isLoading} data-cy="save-rules">
          Save rules
        </button>
      </form>

      <form className="card" onSubmit={onRedeem}>
        <h2>Redeem a coupon</h2>
        <label>
          Coupon code
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="LR-XXXXXXXX" required data-cy="coupon-code" />
        </label>
        <ErrorText error={redeem.error} />
        {redeem.data && (
          <p className="success" data-cy="redeemed">
            Valid: apply {redeem.data.discountPercent}% off. Coupon is now used.
          </p>
        )}
        <button type="submit" disabled={redeem.isLoading} data-cy="redeem">
          Redeem
        </button>
      </form>

      <section className="card wide">
        <h2>Customers</h2>
        <ErrorText error={users.error} />
        <table data-cy="users">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Points</th>
              <th>Receipts</th>
              <th>Coupons</th>
            </tr>
          </thead>
          <tbody>
            {users.data?.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.points}</td>
                <td>{u._count.transactions}</td>
                <td>{u._count.coupons}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
