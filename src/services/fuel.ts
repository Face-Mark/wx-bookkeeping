import type { FuelMeta, LedgerRecord } from "@/types";

/** 单价 / 升数(或度) / 金额 互算；改哪一项由 changed 指定 */
export function calcFuelTriple(
  meta: Partial<FuelMeta>,
  changed: "unitPrice" | "qty" | "amount",
  amountYuan: number,
  isElectric = false
): { unitPrice: number; qty: number; amountYuan: number } {
  let unitPrice = Number(meta.unitPrice) || 0;
  let qty = Number(isElectric ? meta.kwh : meta.liters) || 0;
  let amount = Number(amountYuan) || 0;

  if (changed === "unitPrice" || changed === "qty") {
    amount = Number((unitPrice * qty).toFixed(2));
  } else if (changed === "amount") {
    if (qty > 0) unitPrice = Number((amount / qty).toFixed(3));
    else if (unitPrice > 0) qty = Number((amount / unitPrice).toFixed(3));
  }
  return { unitPrice, qty, amountYuan: amount };
}

export interface FuelInterval {
  fromId: string;
  toId: string;
  litersOrKwh: number;
  distance: number;
  consumption: number; // per 100km
}

/** 两次加满之间计算油耗/电耗 */
export function calcFullTankIntervals(
  records: LedgerRecord[],
  electric = false
): FuelInterval[] {
  const list = records
    .filter(
      (r) =>
        !r.deletedAt &&
        r.fuelMeta &&
        r.fuelMeta.isFull &&
        r.fuelMeta.odometer > 0
    )
    .sort(
      (a, b) =>
        a.fuelMeta!.odometer - b.fuelMeta!.odometer ||
        a.occurredAt.localeCompare(b.occurredAt)
    );

  const intervals: FuelInterval[] = [];
  for (let i = 1; i < list.length; i++) {
    const prev = list[i - 1];
    const cur = list[i];
    const distance = cur.fuelMeta!.odometer - prev.fuelMeta!.odometer;
    if (distance <= 0) continue;
    // 区间油量：上一次加满之后到本次加满（含本次）的 qty 合计 —— 标准算法用「本次加满升数 / 里程差」
    const qty = electric
      ? cur.fuelMeta!.kwh || 0
      : cur.fuelMeta!.liters || 0;
    if (qty <= 0) continue;
    const consumption = Number(((qty / distance) * 100).toFixed(2));
    intervals.push({
      fromId: prev.id,
      toId: cur.id,
      litersOrKwh: qty,
      distance,
      consumption,
    });
  }
  return intervals;
}

export function avgConsumption(intervals: FuelInterval[], n = 5): number | null {
  if (!intervals.length) return null;
  const slice = intervals.slice(-n);
  const avg =
    slice.reduce((s, i) => s + i.consumption, 0) / slice.length;
  return Number(avg.toFixed(2));
}

export function isAbnormalConsumption(value: number, electric = false): boolean {
  if (electric) return value < 5 || value > 50;
  return value < 3 || value > 30;
}

export function isOdometerRollback(prev: number, next: number): boolean {
  return next < prev;
}
