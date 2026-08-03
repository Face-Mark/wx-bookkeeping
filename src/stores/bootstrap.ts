import { useAppStore } from "./app";
import { useUserStore } from "./user";
import { useCategoryStore } from "./category";
import { useLedgerStore } from "./ledger";
import { useProjectStore } from "./project";
import { useVehicleStore } from "./vehicle";

/** 应用启动时加载本地数据；清理缓存后也可再次调用以重建内存态 */
export function bootstrapStores() {
  const ledger = useLedgerStore();
  ledger.reset();

  useAppStore().load();
  useUserStore().load();
  useCategoryStore().load();
  ledger.loadRecentMonths(12);
  useProjectStore().load();
  useVehicleStore().load();
}
