import { useState, type FormEvent } from 'react';
import ErrorText from '../components/ErrorText';
import { useAddReceiptMutation, useCouponsQuery, useMeQuery, useTransactionsQuery } from '../store/api';

const money = new Intl.NumberFormat('en-EG', { style: 'currency', currency: 'EGP' });
const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB');

export default function DashboardPage() {
  const me = useMeQuery();
  const transactions = useTransactionsQuery();
  const coupons = useCouponsQuery();
  const [addReceipt, { isLoading, error }] = useAddReceiptMutation();
  const [receiptNumber, setReceiptNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [success, setSuccess] = useState<string | null>(null);

  if (me.isLoading) return <p className="muted">Loading…</p>;
  if (!me.data) return <ErrorText error={me.error} />;

  const { user, rules, pointsToNextCoupon } = me.data;
  const progress = Math.min(user.points / rules.couponThreshold, 1) * 100;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSuccess(null);
    const result = await addReceipt({ receiptNumber, amount: Number(amount) });
    if (!result.data) return;
    const { pointsEarned, newCoupons } = result.data;
    const couponText = newCoupons.length ? ` You got ${newCoupons.length} new coupon(s)! 🎉` : '';
    setSuccess(`+${pointsEarned} points added.${couponText}`);
    setReceiptNumber('');
    setAmount('');
  }

  return (
    <div className="grid">
      <section className="card points" data-cy="points-card">
        <p className="muted-light">Hi {user.name}, your points</p>
        <p className="big" data-cy="points">
          {user.points}
        </p>
        <div className="bar">
          <div style={{ width: `${progress}%` }} />
        </div>
        <p className="muted-light" data-cy="to-next">
          {pointsToNextCoupon} points to your next {rules.discountPercent}% coupon · 1 point for every{' '}
          {money.format(rules.amountPerPoint)}
        </p>
      </section>

      <form className="card" onSubmit={onSubmit}>
        <h2>Add a receipt</h2>
        <label>
          Receipt number
          <input value={receiptNumber} onChange={(e) => setReceiptNumber(e.target.value)} required data-cy="receipt" />
        </label>
        <label>
          Amount (EGP)
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            data-cy="amount"
          />
        </label>
        <ErrorText error={error} />
        {success && (
          <p className="success" data-cy="success">
            {success}
          </p>
        )}
        <button type="submit" disabled={isLoading} data-cy="add-receipt">
          {isLoading ? 'Adding…' : 'Add receipt'}
        </button>
      </form>

      <section className="card">
        <h2>My coupons</h2>
        {coupons.data?.length ? (
          <ul className="list" data-cy="coupons">
            {coupons.data.map((c) => (
              <li key={c.id} className={c.usedAt ? 'used' : ''}>
                <strong>{c.discountPercent}% off</strong>
                <code>{c.code}</code>
                <span className="muted">{c.usedAt ? `Used ${date(c.usedAt)}` : 'Show this code at the till'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No coupons yet. Keep collecting points!</p>
        )}
      </section>

      <section className="card">
        <h2>My receipts</h2>
        {transactions.data?.length ? (
          <table data-cy="receipts">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {transactions.data.map((t) => (
                <tr key={t.id}>
                  <td>{t.receiptNumber}</td>
                  <td>{date(t.createdAt)}</td>
                  <td>{money.format(t.amount)}</td>
                  <td>+{t.pointsEarned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">No receipts yet.</p>
        )}
      </section>
    </div>
  );
}
