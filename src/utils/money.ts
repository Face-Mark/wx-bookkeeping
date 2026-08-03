/** 金额：分 <-> 元 */

export function yuanToCents(yuan: number | string): number {
  const n = typeof yuan === "string" ? Number(yuan) : yuan;
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function centsToYuan(cents: number): number {
  return (cents || 0) / 100;
}

export function formatYuan(
  cents: number,
  digits = 2,
  withSymbol = true
): string {
  const v = centsToYuan(cents).toFixed(digits);
  return withSymbol ? `¥${v}` : v;
}

export function formatSignedYuan(cents: number, direction: "expense" | "income"): string {
  const abs = formatYuan(Math.abs(cents));
  return direction === "income" ? `+${abs}` : `-${abs}`;
}
