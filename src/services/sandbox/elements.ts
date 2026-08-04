/** 下落沙盒元素定义（纯色，无图片） */

export const EMPTY = 0;

export type ElementId = number;

export interface SandElement {
  id: ElementId;
  name: string;
  color: [number, number, number];
  kind: "powder" | "liquid" | "gas" | "solid" | "energy" | "life";
  category: string;
  density: number;
  flammable?: boolean;
  lifetime?: number;
}

export const ELEMENTS: SandElement[] = [
  { id: 0, name: "空", color: [12, 14, 20], kind: "gas", category: "特别", density: 0 },
  { id: 1, name: "沙子", color: [226, 185, 90], kind: "powder", category: "粉末", density: 2 },
  { id: 2, name: "泥土", color: [121, 85, 61], kind: "powder", category: "粉末", density: 2 },
  { id: 3, name: "湿土", color: [78, 52, 36], kind: "powder", category: "粉末", density: 3 },
  { id: 4, name: "石头", color: [120, 124, 132], kind: "solid", category: "固体", density: 9 },
  { id: 5, name: "雪", color: [235, 242, 255], kind: "powder", category: "粉末", density: 1 },
  { id: 6, name: "火药", color: [55, 55, 58], kind: "powder", category: "粉末", density: 2, flammable: true },
  { id: 7, name: "水", color: [56, 132, 230], kind: "liquid", category: "液体", density: 4 },
  { id: 8, name: "油", color: [48, 110, 48], kind: "liquid", category: "液体", density: 3, flammable: true },
  { id: 9, name: "熔岩", color: [255, 96, 32], kind: "liquid", category: "液体", density: 6 },
  { id: 10, name: "木头", color: [140, 90, 45], kind: "solid", category: "固体", density: 8, flammable: true },
  { id: 11, name: "冰", color: [170, 220, 250], kind: "solid", category: "固体", density: 8 },
  { id: 12, name: "墙", color: [72, 76, 86], kind: "solid", category: "固体", density: 99 },
  { id: 13, name: "木炭", color: [40, 40, 44], kind: "solid", category: "固体", density: 8, flammable: true },
  { id: 14, name: "蒸汽", color: [190, 205, 220], kind: "gas", category: "气体", density: 0, lifetime: 140 },
  { id: 15, name: "烟", color: [90, 90, 96], kind: "gas", category: "气体", density: 0, lifetime: 90 },
  { id: 16, name: "火", color: [255, 140, 40], kind: "energy", category: "能源", density: 0, lifetime: 45 },
  { id: 17, name: "火花", color: [255, 220, 120], kind: "energy", category: "能源", density: 0, lifetime: 14 },
  { id: 18, name: "种子", color: [90, 160, 70], kind: "powder", category: "生命", density: 2 },
  { id: 19, name: "植物", color: [52, 168, 83], kind: "life", category: "生命", density: 8, flammable: true },
  { id: 20, name: "盐", color: [230, 230, 235], kind: "powder", category: "粉末", density: 2 },
  { id: 21, name: "盐水", color: [90, 160, 200], kind: "liquid", category: "液体", density: 4 },
  { id: 22, name: "酸", color: [160, 230, 70], kind: "liquid", category: "液体", density: 4 },
  { id: 23, name: "玻璃", color: [160, 210, 220], kind: "solid", category: "固体", density: 9 },
  { id: 24, name: "粘土", color: [168, 132, 98], kind: "powder", category: "粉末", density: 3 },
  { id: 25, name: "砖块", color: [168, 72, 52], kind: "solid", category: "固体", density: 9 },
  { id: 26, name: "煤", color: [36, 36, 40], kind: "powder", category: "粉末", density: 2, flammable: true },
  { id: 27, name: "酒精", color: [180, 220, 255], kind: "liquid", category: "液体", density: 2, flammable: true },
  { id: 28, name: "蜂蜜", color: [212, 148, 40], kind: "liquid", category: "液体", density: 5 },
  { id: 29, name: "蜡", color: [240, 220, 170], kind: "solid", category: "固体", density: 7, flammable: true },
  { id: 30, name: "金属", color: [150, 158, 170], kind: "solid", category: "固体", density: 12 },
  { id: 31, name: "云", color: [210, 218, 230], kind: "gas", category: "气体", density: 0, lifetime: 160 },
  { id: 32, name: "沼气", color: [120, 160, 90], kind: "gas", category: "气体", density: 0, flammable: true, lifetime: 120 },
  { id: 33, name: "雷电", color: [200, 220, 255], kind: "energy", category: "能源", density: 0, lifetime: 10 },
  { id: 34, name: "真菌", color: [180, 140, 200], kind: "life", category: "生命", density: 8, flammable: true },
  { id: 35, name: "水泥", color: [140, 142, 148], kind: "liquid", category: "液体", density: 5, lifetime: 90 },
  { id: 36, name: "混凝土", color: [110, 112, 118], kind: "solid", category: "固体", density: 10 },
  { id: 37, name: "砾石", color: [140, 138, 130], kind: "powder", category: "粉末", density: 4 },
  { id: 38, name: "面粉", color: [245, 238, 220], kind: "powder", category: "粉末", density: 1, flammable: true },
  { id: 39, name: "胶水", color: [230, 210, 170], kind: "powder", category: "粉末", density: 3 },
  { id: 40, name: "墨水", color: [28, 32, 48], kind: "liquid", category: "液体", density: 4 },
  { id: 41, name: "牛奶", color: [245, 245, 240], kind: "liquid", category: "液体", density: 4 },
  { id: 42, name: "凝乳", color: [250, 248, 230], kind: "powder", category: "粉末", density: 2 },
  { id: 43, name: "橡胶", color: [50, 50, 55], kind: "solid", category: "固体", density: 8, flammable: true },
  { id: 44, name: "氢气", color: [200, 230, 255], kind: "gas", category: "气体", density: 0, flammable: true, lifetime: 100 },
  { id: 45, name: "氧气", color: [160, 210, 255], kind: "gas", category: "气体", density: 0, lifetime: 110 },
  { id: 46, name: "等离子体", color: [180, 120, 255], kind: "energy", category: "能源", density: 0, lifetime: 18 },
  { id: 47, name: "花朵", color: [255, 120, 160], kind: "life", category: "生命", density: 8, flammable: true },
  { id: 48, name: "藤蔓", color: [40, 120, 60], kind: "life", category: "生命", density: 8, flammable: true },
  { id: 49, name: "花粉", color: [255, 230, 140], kind: "life", category: "生命", density: 1, flammable: true, lifetime: 100 },
  { id: 50, name: "竹子", color: [90, 170, 80], kind: "life", category: "生命", density: 8, flammable: true },
  { id: 51, name: "蘑菇", color: [200, 160, 120], kind: "life", category: "生命", density: 8, flammable: true },
  { id: 52, name: "根系", color: [100, 70, 45], kind: "life", category: "生命", density: 8 },
  { id: 53, name: "虫子", color: [90, 60, 40], kind: "life", category: "生命", density: 3 },
  { id: 54, name: "病毒", color: [180, 60, 200], kind: "life", category: "生命", density: 2 },
];

export const ELEMENT_MAP = new Map(ELEMENTS.map((e) => [e.id, e]));

export const CATEGORIES = ["粉末", "液体", "固体", "气体", "能源", "生命"];

export function selectableElements() {
  return ELEMENTS.filter((e) => e.id !== EMPTY);
}

export function colorOf(id: ElementId): [number, number, number] {
  return ELEMENT_MAP.get(id)?.color || [12, 14, 20];
}
