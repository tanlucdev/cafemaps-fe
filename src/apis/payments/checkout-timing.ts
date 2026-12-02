export function checkoutSecondsRemaining(expiresAt: number, now: number) {
  return Math.max(0, Math.ceil((expiresAt - now) / 1000));
}

export function paymentStatusInterval(
  orderCode: number,
  expiresAt: number,
  now: number,
) {
  // Keep polling briefly after expiry for a late webhook.
  if (now >= expiresAt + 60_000) return false;
  return 2_000 + (orderCode % 400);
}
