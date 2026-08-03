/** 账本与业务共用类型 */

export type BookType = "renovation" | "car";
export type Direction = "expense" | "income";
export type ProjectStatus =
  | "preparing"
  | "building"
  | "finishing"
  | "done"
  | "archived";
export type MilestoneStatus = "pending" | "partial" | "paid" | "overdue";
export type FuelType = "gasoline" | "diesel" | "electric" | "hybrid";
export type ChargeMode = "slow" | "fast";

export interface UserProfile {
  nickName: string;
  avatarUrl: string;
  openId?: string;
  lastSyncAt?: string;
  loggedIn: boolean;
}

export interface Project {
  id: string;
  name: string;
  address?: string;
  startDate: string;
  endDate?: string;
  status: ProjectStatus;
  totalBudgetCents: number;
  current: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetItem {
  id: string;
  projectId: string;
  /** 一级分类 id 或自定义预算包名 */
  categoryId?: string;
  packName?: string;
  budgetCents: number;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  planAmountCents: number;
  planDate: string;
  paidAmountCents: number;
  paidDate?: string;
  status: MilestoneStatus;
  recordIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Vehicle {
  id: string;
  name: string;
  model?: string;
  plate?: string;
  odometer: number;
  tankCapacity?: number;
  fuelType: FuelType;
  defaultOctane?: string;
  insuranceDate?: string;
  inspectDate?: string;
  roadDate?: string;
  current: boolean;
  archived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MaintainPlan {
  id: string;
  vehicleId: string;
  title: string;
  lastOdo?: number;
  lastDate?: string;
  cycleKm?: number;
  cycleMonths?: number;
  nextDueDate?: string;
  nextDueOdo?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  bookType: BookType;
  parentId?: string | null;
  name: string;
  icon: string;
  color: string;
  sort: number;
  enabled: boolean;
  system: boolean;
}

export interface FuelMeta {
  unitPrice: number;
  liters?: number;
  kwh?: number;
  isFull: boolean;
  odometer: number;
  station?: string;
  octane?: string;
  chargeMode?: ChargeMode;
}

export interface LedgerRecord {
  id: string;
  bookType: BookType;
  direction: Direction;
  amountCents: number;
  categoryId: string;
  subCategoryId?: string;
  occurredAt: string;
  note?: string;
  photos: string[];
  tags: string[];
  projectId?: string;
  vehicleId?: string;
  stageId?: string;
  roomId?: string;
  fuelMeta?: FuelMeta;
  milestoneId?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface AppSettings {
  remindEnabled: boolean;
  currencyDigits: number;
  includeLoanInCost: boolean;
  includeFineInCost: boolean;
  syncEnabled: boolean;
  overBudgetWarnPercent: number;
  allowOverBudgetPercent: number;
  schemaVersion: number;
}

export interface DimOption {
  id: string;
  name: string;
  sort: number;
}

export const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: AppSettings = {
  remindEnabled: true,
  currencyDigits: 2,
  includeLoanInCost: false,
  includeFineInCost: true,
  syncEnabled: false,
  overBudgetWarnPercent: 80,
  allowOverBudgetPercent: 0,
  schemaVersion: SCHEMA_VERSION,
};

export const DEFAULT_USER: UserProfile = {
  nickName: "未登录用户",
  avatarUrl: "",
  loggedIn: false,
};

export const RENOVATION_STAGES: DimOption[] = [
  { id: "stage_demolish", name: "拆除", sort: 1 },
  { id: "stage_hydro", name: "水电", sort: 2 },
  { id: "stage_mudwood", name: "泥木", sort: 3 },
  { id: "stage_paint", name: "油漆", sort: 4 },
  { id: "stage_install", name: "安装", sort: 5 },
  { id: "stage_soft", name: "软装", sort: 6 },
  { id: "stage_accept", name: "验收", sort: 7 },
];

export const RENOVATION_ROOMS: DimOption[] = [
  { id: "room_living", name: "客厅", sort: 1 },
  { id: "room_master", name: "主卧", sort: 2 },
  { id: "room_second", name: "次卧", sort: 3 },
  { id: "room_kitchen", name: "厨房", sort: 4 },
  { id: "room_bath", name: "卫生间", sort: 5 },
  { id: "room_balcony", name: "阳台", sort: 6 },
  { id: "room_whole", name: "全屋", sort: 7 },
  { id: "room_public", name: "公共", sort: 8 },
];

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  preparing: "筹备",
  building: "施工中",
  finishing: "收尾",
  done: "已完工",
  archived: "已归档",
};

export const MAX_AMOUNT_CENTS = 999_0000_00; // 999 万
