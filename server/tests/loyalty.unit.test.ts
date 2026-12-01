import { pointsFor, pointsToNextCoupon } from '../src/services/loyalty';

describe('pointsFor', () => {
  it('gives 1 point per 10 EGP', () => {
    expect(pointsFor(100, 10)).toBe(10);
  });

  it('ignores the part that does not make a full point', () => {
    expect(pointsFor(19.99, 10)).toBe(1);
    expect(pointsFor(9.99, 10)).toBe(0);
  });
});

describe('pointsToNextCoupon', () => {
  it('counts down to the threshold and never goes below 0', () => {
    expect(pointsToNextCoupon(30, 100)).toBe(70);
    expect(pointsToNextCoupon(120, 100)).toBe(0);
  });
});
