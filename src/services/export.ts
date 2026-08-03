import type { Category, LedgerRecord } from "@/types";
import { centsToYuan } from "@/utils/money";

function escapeCsv(v: string | number): string {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function recordsToCsv(
  records: LedgerRecord[],
  categories: Category[]
): string {
  const nameOf = (id?: string) =>
    categories.find((c) => c.id === id)?.name || id || "";
  const header = [
    "时间",
    "账本",
    "收支",
    "金额(元)",
    "一级分类",
    "二级分类",
    "备注",
    "项目/车辆ID",
  ];
  const rows = records
    .filter((r) => !r.deletedAt)
    .map((r) =>
      [
        r.occurredAt,
        r.bookType === "renovation" ? "装修" : "爱车",
        r.direction === "expense" ? "支出" : "收入",
        centsToYuan(r.amountCents).toFixed(2),
        nameOf(r.categoryId),
        nameOf(r.subCategoryId),
        r.note || "",
        r.projectId || r.vehicleId || "",
      ]
        .map(escapeCsv)
        .join(",")
    );
  // UTF-8 BOM for Excel
  return `\uFEFF${header.join(",")}\n${rows.join("\n")}`;
}

export function downloadCsv(filename: string, content: string): void {
  // #ifdef H5
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  // #endif
  // #ifndef H5
  uni.setClipboardData({
    data: content,
    success: () => {
      uni.showToast({ title: "已复制 CSV，可粘贴保存", icon: "none" });
    },
  });
  // #endif
}
