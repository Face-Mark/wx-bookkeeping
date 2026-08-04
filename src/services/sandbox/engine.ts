import {
  EMPTY,
  ELEMENT_MAP,
  type ElementId,
  colorOf,
} from "./elements";

const SAND = 1;
const DIRT = 2;
const MUD = 3;
const STONE = 4;
const SNOW = 5;
const GUNPOWDER = 6;
const WATER = 7;
const OIL = 8;
const LAVA = 9;
const WOOD = 10;
const ICE = 11;
const WALL = 12;
const CHARCOAL = 13;
const STEAM = 14;
const SMOKE = 15;
const FIRE = 16;
const SPARK = 17;
const SEED = 18;
const PLANT = 19;
const SALT = 20;
const BRINE = 21;
const ACID = 22;
const GLASS = 23;
const CLAY = 24;
const BRICK = 25;
const COAL = 26;
const ALCOHOL = 27;
const HONEY = 28;
const WAX = 29;
const METAL = 30;
const CLOUD = 31;
const METHANE = 32;
const LIGHTNING = 33;
const FUNGUS = 34;
const CEMENT = 35;
const CONCRETE = 36;
const GRAVEL = 37;
const FLOUR = 38;
const GLUE = 39;
const INK = 40;
const MILK = 41;
const CURD = 42;
const RUBBER = 43;
const HYDROGEN = 44;
const OXYGEN = 45;
const PLASMA = 46;
const FLOWER = 47;
const VINE = 48;
const POLLEN = 49;
const BAMBOO = 50;
const MUSHROOM = 51;
const ROOTS = 52;
const BUG = 53;
const VIRUS = 54;

function isEmpty(id: ElementId) {
  return id === EMPTY;
}

function canFallThrough(below: ElementId, self: ElementId) {
  if (isEmpty(below)) return true;
  const a = ELEMENT_MAP.get(self);
  const b = ELEMENT_MAP.get(below);
  if (!a || !b) return false;
  if (b.kind === "solid" || b.kind === "life" || below === WALL) return false;
  // denser sinks into lighter liquid/powder
  if (
    (a.kind === "powder" || a.kind === "liquid") &&
    (b.kind === "liquid" || b.kind === "powder") &&
    a.density > b.density
  ) {
    return true;
  }
  return false;
}

export class SandEngine {
  readonly w: number;
  readonly h: number;
  grid: Uint8Array;
  life: Uint16Array;
  private swapped = false;

  constructor(w = 90, h = 140) {
    this.w = w;
    this.h = h;
    this.grid = new Uint8Array(w * h);
    this.life = new Uint16Array(w * h);
  }

  idx(x: number, y: number) {
    return y * this.w + x;
  }

  inBounds(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x: number, y: number) {
    if (!this.inBounds(x, y)) return WALL;
    return this.grid[this.idx(x, y)];
  }

  set(x: number, y: number, id: ElementId, life = 0) {
    if (!this.inBounds(x, y)) return;
    const i = this.idx(x, y);
    this.grid[i] = id;
    const def = ELEMENT_MAP.get(id);
    this.life[i] = life || def?.lifetime || 0;
  }

  clear() {
    this.grid.fill(EMPTY);
    this.life.fill(0);
  }

  paint(cx: number, cy: number, id: ElementId, radius: number) {
    const r2 = radius * radius;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > r2) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!this.inBounds(x, y)) continue;
        if (id === EMPTY) {
          this.set(x, y, EMPTY);
        } else if (isEmpty(this.get(x, y)) || id === WALL) {
          this.set(x, y, id);
        }
      }
    }
  }

  private swap(x1: number, y1: number, x2: number, y2: number) {
    const i = this.idx(x1, y1);
    const j = this.idx(x2, y2);
    const g = this.grid[i];
    this.grid[i] = this.grid[j];
    this.grid[j] = g;
    const l = this.life[i];
    this.life[i] = this.life[j];
    this.life[j] = l;
    this.swapped = true;
  }

  private moveTo(x: number, y: number, nx: number, ny: number) {
    if (!this.inBounds(nx, ny)) return false;
    const dest = this.get(nx, ny);
    const self = this.get(x, y);
    if (isEmpty(dest)) {
      this.swap(x, y, nx, ny);
      return true;
    }
    if (canFallThrough(dest, self)) {
      this.swap(x, y, nx, ny);
      return true;
    }
    return false;
  }

  private reactNeighbors(x: number, y: number, id: ElementId) {
    const nbs: [number, number][] = [
      [x, y - 1],
      [x, y + 1],
      [x - 1, y],
      [x + 1, y],
    ];
    for (const [nx, ny] of nbs) {
      if (!this.inBounds(nx, ny)) continue;
      const other = this.get(nx, ny);
      // water + fire/spark -> steam, kill fire
      if (
        (id === WATER || id === BRINE) &&
        (other === FIRE || other === SPARK || other === LAVA || other === LIGHTNING || other === PLASMA)
      ) {
        if (other === LAVA) {
          this.set(nx, ny, STONE);
          this.set(x, y, STEAM);
        } else {
          this.set(nx, ny, EMPTY);
          this.set(x, y, Math.random() < 0.5 ? STEAM : WATER);
        }
        return;
      }
      // lava + water
      if (id === LAVA && (other === WATER || other === BRINE || other === ICE || other === SNOW)) {
        this.set(x, y, STONE);
        this.set(nx, ny, STEAM);
        return;
      }
      // dirt + water -> mud
      if (id === DIRT && (other === WATER || other === BRINE)) {
        this.set(x, y, MUD);
        if (Math.random() < 0.3) this.set(nx, ny, EMPTY);
        return;
      }
      // clay + water -> mud-like wet clay
      if (id === CLAY && (other === WATER || other === BRINE)) {
        this.set(x, y, MUD);
        if (Math.random() < 0.25) this.set(nx, ny, EMPTY);
        return;
      }
      // clay near fire/lava -> brick
      if (id === CLAY && (other === FIRE || other === LAVA || other === SPARK) && Math.random() < 0.08) {
        this.set(x, y, BRICK);
        return;
      }
      // wax melts near heat
      if (id === WAX && (other === FIRE || other === LAVA || other === SPARK || other === LIGHTNING || other === PLASMA)) {
        this.set(x, y, OIL);
        return;
      }
      // rubber near heat -> oil/smoke
      if (id === RUBBER && (other === FIRE || other === LAVA || other === SPARK || other === LIGHTNING || other === PLASMA)) {
        this.set(x, y, Math.random() < 0.5 ? OIL : SMOKE);
        return;
      }
      // snow/ice melt near fire/lava/plasma
      if (
        (id === SNOW || id === ICE) &&
        (other === FIRE || other === LAVA || other === SPARK || other === LIGHTNING || other === PLASMA)
      ) {
        this.set(x, y, WATER);
        return;
      }
      // salt + water -> brine
      if (id === SALT && other === WATER) {
        this.set(nx, ny, BRINE);
        this.set(x, y, EMPTY);
        return;
      }
      // milk + acid -> curd
      if (id === MILK && other === ACID) {
        this.set(x, y, CURD);
        if (Math.random() < 0.4) this.set(nx, ny, EMPTY);
        return;
      }
      if (id === ACID && other === MILK) {
        this.set(nx, ny, CURD);
        if (Math.random() < 0.4) this.set(x, y, EMPTY);
        return;
      }
      // ink dilutes in water; stains mud
      if (id === INK && (other === WATER || other === BRINE)) {
        if (Math.random() < 0.55) this.set(x, y, EMPTY);
        else this.set(x, y, WATER);
        return;
      }
      if (id === INK && other === MUD && Math.random() < 0.08) {
        // deepen mud visually by leaving ink absorbed (mud stays, ink consumed)
        this.set(x, y, EMPTY);
        return;
      }
      // cement + water -> harden faster
      if (id === CEMENT && (other === WATER || other === BRINE)) {
        const i = this.idx(x, y);
        this.life[i] = Math.max(1, Math.floor(this.life[i] * 0.5));
        if (Math.random() < 0.15) this.set(nx, ny, EMPTY);
        return;
      }
      // acid eats wood/plant/dirt/metal/vine/flower/life
      if (
        id === ACID &&
        (other === WOOD ||
          other === PLANT ||
          other === FUNGUS ||
          other === FLOWER ||
          other === VINE ||
          other === BAMBOO ||
          other === MUSHROOM ||
          other === ROOTS ||
          other === BUG ||
          other === VIRUS ||
          other === POLLEN ||
          other === DIRT ||
          other === MUD ||
          other === CLAY ||
          other === METAL)
      ) {
        if (other === METAL) {
          if (Math.random() < 0.08) {
            this.set(nx, ny, EMPTY);
            if (Math.random() < 0.3) this.set(x, y, EMPTY);
          }
        } else {
          this.set(nx, ny, Math.random() < 0.5 ? SMOKE : EMPTY);
          if (Math.random() < 0.25) this.set(x, y, EMPTY);
        }
        return;
      }
      // oxygen boosts nearby fire life
      if (id === OXYGEN && (other === FIRE || other === SPARK || other === PLASMA)) {
        const j = this.idx(nx, ny);
        this.life[j] = Math.min(80, this.life[j] + 8);
        if (Math.random() < 0.2) this.set(x, y, EMPTY);
        return;
      }
      // fire/spark/lightning/plasma ignite flammable
      if (
        (id === FIRE || id === SPARK || id === LIGHTNING || id === PLASMA) &&
        ELEMENT_MAP.get(other)?.flammable
      ) {
        if (other === GUNPOWDER) {
          this.explode(nx, ny, 3);
        } else if (other === METHANE || other === HYDROGEN) {
          this.explode(nx, ny, 2);
        } else if (other === OIL || other === ALCOHOL) {
          this.set(nx, ny, FIRE);
        } else if (other === WAX || other === RUBBER) {
          this.set(nx, ny, OIL);
        } else if (
          other === WOOD ||
          other === PLANT ||
          other === FUNGUS ||
          other === FLOWER ||
          other === VINE ||
          other === BAMBOO ||
          other === MUSHROOM ||
          other === POLLEN
        ) {
          this.set(nx, ny, Math.random() < 0.4 ? CHARCOAL : FIRE);
        } else if (other === CHARCOAL || other === COAL || other === FLOUR) {
          this.set(nx, ny, FIRE);
        }
        return;
      }
      // plasma melts ice/snow and may glass sand
      if (id === PLASMA) {
        if (other === ICE || other === SNOW) {
          this.set(nx, ny, WATER);
          return;
        }
        if (other === SAND && Math.random() < 0.05) {
          this.set(nx, ny, GLASS);
          return;
        }
      }
      // lava ignites
      if (id === LAVA && ELEMENT_MAP.get(other)?.flammable) {
        if (other === GUNPOWDER) this.explode(nx, ny, 3);
        else if (other === METHANE || other === HYDROGEN) this.explode(nx, ny, 2);
        else if (other === WAX || other === RUBBER) this.set(nx, ny, OIL);
        else this.set(nx, ny, FIRE);
        return;
      }
      // seed grows on mud/dirt with nearby water
      if (id === SEED && (other === DIRT || other === MUD)) {
        let wet = other === MUD;
        for (const [wx, wy] of nbs) {
          const t = this.get(wx, wy);
          if (t === WATER || t === BRINE || t === MUD) wet = true;
        }
        if (wet && Math.random() < 0.02) {
          this.set(x, y, PLANT);
        }
        return;
      }
      // sand+lava -> glass chance
      if (id === SAND && other === LAVA && Math.random() < 0.02) {
        this.set(x, y, GLASS);
        return;
      }
      // gravel sinters near lava
      if (id === GRAVEL && other === LAVA && Math.random() < 0.03) {
        this.set(x, y, STONE);
        return;
      }
    }
  }

  private explode(cx: number, cy: number, r: number) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!this.inBounds(x, y)) continue;
        if (this.get(x, y) === WALL) continue;
        const roll = Math.random();
        if (roll < 0.45) this.set(x, y, FIRE);
        else if (roll < 0.75) this.set(x, y, SMOKE);
        else this.set(x, y, SPARK);
      }
    }
  }

  private updatePowder(x: number, y: number, id: ElementId) {
    if (this.moveTo(x, y, x, y + 1)) return;
    const dir = Math.random() < 0.5 ? -1 : 1;
    // glue: sticky, rarely slides diagonally
    const slideChance = id === GLUE ? 0.2 : 1;
    if (Math.random() < slideChance) {
      if (this.moveTo(x, y, x + dir, y + 1)) return;
      if (this.moveTo(x, y, x - dir, y + 1)) return;
    }
    this.reactNeighbors(x, y, id);
  }

  private updateGas(x: number, y: number, id: ElementId) {
    const i = this.idx(x, y);
    if (this.life[i] > 0) {
      this.life[i]--;
      if (this.life[i] <= 0) {
        // steam cools to water sometimes
        if (id === STEAM && Math.random() < 0.35) this.set(x, y, WATER);
        else this.set(x, y, EMPTY);
        return;
      }
    }
    // cloud rains downward
    if (id === CLOUD && Math.random() < 0.04 && isEmpty(this.get(x, y + 1))) {
      this.set(x, y + 1, WATER);
    }
    // oxygen boosts fire
    if (id === OXYGEN) {
      this.reactNeighbors(x, y, id);
    }
    // methane / hydrogen ignite from nearby fire
    if (id === METHANE || id === HYDROGEN) {
      this.reactNeighbors(x, y, id);
      const nbs: [number, number][] = [
        [x, y - 1],
        [x, y + 1],
        [x - 1, y],
        [x + 1, y],
      ];
      for (const [nx, ny] of nbs) {
        const o = this.get(nx, ny);
        if (o === FIRE || o === SPARK || o === LIGHTNING || o === LAVA || o === PLASMA) {
          this.explode(x, y, 2);
          return;
        }
      }
    }
    const dir = Math.random() < 0.5 ? -1 : 1;
    if (this.moveTo(x, y, x, y - 1)) return;
    if (this.moveTo(x, y, x + dir, y - 1)) return;
    if (this.moveTo(x, y, x + dir, y)) return;
    if (this.moveTo(x, y, x - dir, y)) return;
  }

  private updateFire(x: number, y: number, id: ElementId) {
    const i = this.idx(x, y);
    if (this.life[i] > 0) {
      this.life[i]--;
      if (this.life[i] <= 0) {
        if (id === LIGHTNING) this.set(x, y, EMPTY);
        else if (id === PLASMA) this.set(x, y, Math.random() < 0.6 ? SMOKE : EMPTY);
        else this.set(x, y, Math.random() < 0.5 ? SMOKE : EMPTY);
        return;
      }
    }
    this.reactNeighbors(x, y, id);
    const dir = Math.random() < 0.5 ? -1 : 1;
    if (id === LIGHTNING) {
      if (Math.random() < 0.5) this.moveTo(x, y, x + dir, y + 1);
      else this.moveTo(x, y, x, y + 1);
      return;
    }
    if (id === PLASMA) {
      // hot plasma drifts chaotically
      if (Math.random() < 0.5) this.moveTo(x, y, x + dir, y - 1);
      else if (Math.random() < 0.5) this.moveTo(x, y, x + dir, y);
      else this.moveTo(x, y, x, y - 1);
      return;
    }
    if (Math.random() < 0.6) this.moveTo(x, y, x + dir, y - 1);
    else this.moveTo(x, y, x, y - 1);
  }

  private tryRootDown(x: number, y: number, chance: number) {
    if (Math.random() >= chance) return;
    const dirs: [number, number][] = [
      [0, 1],
      [-1, 1],
      [1, 1],
    ];
    const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
    const nx = x + dx;
    const ny = y + dy;
    const t = this.get(nx, ny);
    if (t === DIRT || t === MUD) this.set(nx, ny, ROOTS);
  }

  private updatePlant(x: number, y: number) {
    this.reactNeighbors(x, y, PLANT);
    this.tryRootDown(x, y, 0.01);
    // grow upward slowly into empty; tip may bloom
    if (Math.random() < 0.01 && isEmpty(this.get(x, y - 1))) {
      this.set(x, y - 1, Math.random() < 0.15 ? FLOWER : PLANT);
    }
  }

  private updateFlower(x: number, y: number) {
    this.reactNeighbors(x, y, FLOWER);
    // release pollen into adjacent empty（低概率，避免刷屏）
    if (Math.random() < 0.003) {
      const nbs: [number, number][] = [
        [x, y - 1],
        [x - 1, y],
        [x + 1, y],
        [x, y + 1],
      ];
      const [nx, ny] = nbs[Math.floor(Math.random() * nbs.length)];
      if (isEmpty(this.get(nx, ny))) this.set(nx, ny, POLLEN);
    }
  }

  private updatePollen(x: number, y: number) {
    const i = this.idx(x, y);
    if (this.life[i] > 0) {
      this.life[i]--;
      if (this.life[i] <= 0) {
        this.set(x, y, EMPTY);
        return;
      }
    }
    this.reactNeighbors(x, y, POLLEN);
    // land on mud -> seed
    const nbs: [number, number][] = [
      [x, y + 1],
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
    ];
    for (const [nx, ny] of nbs) {
      if (this.get(nx, ny) === MUD && Math.random() < 0.04) {
        this.set(x, y, SEED);
        return;
      }
    }
    // drift upward
    const dir = Math.random() < 0.5 ? -1 : 1;
    if (this.moveTo(x, y, x, y - 1)) return;
    if (this.moveTo(x, y, x + dir, y - 1)) return;
    if (Math.random() < 0.3) this.moveTo(x, y, x + dir, y);
  }

  private updateBamboo(x: number, y: number) {
    this.reactNeighbors(x, y, BAMBOO);
    this.tryRootDown(x, y, 0.015);
    if (Math.random() < 0.025 && isEmpty(this.get(x, y - 1))) {
      this.set(x, y - 1, BAMBOO);
    }
  }

  private touchesTypes(x: number, y: number, types: number[]) {
    const nbs: [number, number][] = [
      [x, y - 1],
      [x, y + 1],
      [x - 1, y],
      [x + 1, y],
    ];
    for (const [nx, ny] of nbs) {
      if (types.includes(this.get(nx, ny))) return true;
    }
    return false;
  }

  /** 蘑菇：竖直落到土/木才算有根；旁贴有根的茎则视为伞盖 */
  private mushroomSupport(
    x: number,
    y: number
  ): { ok: boolean; height: number; isCap: boolean } {
    let height = 0;
    let cy = y;
    while (this.inBounds(x, cy) && this.get(x, cy) === MUSHROOM) {
      height++;
      cy++;
      if (height > 20) break;
    }
    const base = this.get(x, cy);
    const grounded =
      base === WOOD ||
      base === CHARCOAL ||
      base === DIRT ||
      base === MUD ||
      base === STONE ||
      base === BRICK;
    if (grounded) return { ok: true, height, isCap: false };

    for (const dx of [-1, 1]) {
      if (this.get(x + dx, y) !== MUSHROOM) continue;
      let ncy = y;
      let nh = 0;
      while (this.inBounds(x + dx, ncy) && this.get(x + dx, ncy) === MUSHROOM) {
        nh++;
        ncy++;
        if (nh > 20) break;
      }
      const nbase = this.get(x + dx, ncy);
      const nOk =
        nbase === WOOD ||
        nbase === CHARCOAL ||
        nbase === DIRT ||
        nbase === MUD ||
        nbase === STONE ||
        nbase === BRICK;
      if (nOk) return { ok: true, height: nh, isCap: true };
    }
    return { ok: false, height: 0, isCap: false };
  }

  private updateMushroom(x: number, y: number) {
    this.reactNeighbors(x, y, MUSHROOM);
    const { ok, height, isCap } = this.mushroomSupport(x, y);
    if (!ok) {
      if (Math.random() < 0.05) this.set(x, y, EMPTY);
      return;
    }
    // 伞盖不再生长
    if (isCap) return;

    const MAX_STEM = 5;
    const isTip = isEmpty(this.get(x, y - 1));

    if (isTip && height < MAX_STEM && Math.random() < 0.01) {
      this.set(x, y - 1, MUSHROOM);
      return;
    }

    if (isTip && height >= 3 && Math.random() < 0.015) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      const cx = x + dir;
      if (!isEmpty(this.get(cx, y))) return;
      let cap = 0;
      for (let dx = 1; dx <= 3; dx++) {
        if (this.get(x + dx * dir, y) === MUSHROOM) cap++;
        else break;
      }
      if (cap >= 2) return;
      this.set(cx, y, MUSHROOM);
    }
  }

  private updateRoots(x: number, y: number) {
    this.reactNeighbors(x, y, ROOTS);
    if (Math.random() >= 0.02) return;
    const dirs: [number, number][] = [
      [0, 1],
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ];
    const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
    const nx = x + dx;
    const ny = y + dy;
    const t = this.get(nx, ny);
    if (t === DIRT || t === MUD) this.set(nx, ny, ROOTS);
  }

  private updateBug(x: number, y: number) {
    this.reactNeighbors(x, y, BUG);
    const nbs: [number, number][] = [
      [x, y - 1],
      [x, y + 1],
      [x - 1, y],
      [x + 1, y],
    ];
    for (const [nx, ny] of nbs) {
      if (this.get(nx, ny) === ACID) {
        this.set(x, y, EMPTY);
        return;
      }
    }
    if (Math.random() >= 0.35) return;
    const [nx, ny] = nbs[Math.floor(Math.random() * nbs.length)];
    const t = this.get(nx, ny);
    if (isEmpty(t) || t === DIRT || t === MUD || t === PLANT) {
      // crawl: leave empty behind when entering empty; overwrite plant sometimes
      if (isEmpty(t) || t === PLANT) {
        this.set(nx, ny, BUG);
        this.set(x, y, EMPTY);
      } else if (t === DIRT || t === MUD) {
        // burrow briefly then emerge - swap with dirt visually as stay on surface prefer empty
        if (Math.random() < 0.4) {
          this.swap(x, y, nx, ny);
        }
      }
    }
  }

  private updateVirus(x: number, y: number) {
    this.reactNeighbors(x, y, VIRUS);
    const nbs: [number, number][] = [
      [x, y - 1],
      [x, y + 1],
      [x - 1, y],
      [x + 1, y],
    ];
    for (const [nx, ny] of nbs) {
      const o = this.get(nx, ny);
      if (o === FIRE || o === SPARK || o === ACID || o === LAVA || o === PLASMA) {
        this.set(x, y, EMPTY);
        return;
      }
    }
    if (Math.random() >= 0.03) return;
    const [nx, ny] = nbs[Math.floor(Math.random() * nbs.length)];
    const t = this.get(nx, ny);
    if (t === PLANT || t === FUNGUS || t === FLOWER || t === VINE || t === BAMBOO) {
      this.set(nx, ny, VIRUS);
    }
  }

  private updateFungus(x: number, y: number) {
    this.reactNeighbors(x, y, FUNGUS);
    // 真菌：只腐蚀木头/植物/木炭，不在空地自我铺开成团
    if (Math.random() >= 0.02) return;
    const nbs: [number, number][] = [
      [x, y - 1],
      [x, y + 1],
      [x - 1, y],
      [x + 1, y],
    ];
    for (let i = nbs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = nbs[i];
      nbs[i] = nbs[j];
      nbs[j] = tmp;
    }
    for (const [nx, ny] of nbs) {
      const t = this.get(nx, ny);
      if (t === WOOD || t === PLANT || t === CHARCOAL || t === BAMBOO) {
        this.set(nx, ny, FUNGUS);
        return;
      }
    }
    // 空格必须贴着宿主（木/植物），不能只贴真菌
    if (Math.random() < 0.35) {
      for (const [nx, ny] of nbs) {
        if (!isEmpty(this.get(nx, ny))) continue;
        if (this.touchesTypes(nx, ny, [WOOD, PLANT, CHARCOAL, BAMBOO])) {
          this.set(nx, ny, FUNGUS);
          return;
        }
      }
    }
  }

  private updateVine(x: number, y: number) {
    this.reactNeighbors(x, y, VINE);
    // 藤蔓：贴墙/木攀爬；只长到「也贴着支撑物」的空格
    const supports = [WALL, WOOD, BRICK, STONE, CONCRETE, GLASS, METAL];
    const anchored = this.touchesTypes(x, y, supports);
    if (!anchored) {
      if (Math.random() < 0.015 && isEmpty(this.get(x, y + 1))) {
        this.set(x, y + 1, VINE);
      }
      return;
    }
    if (Math.random() >= 0.03) return;
    const dirs: [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [-1, -1],
      [1, -1],
      [0, 1],
    ];
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = dirs[i];
      dirs[i] = dirs[j];
      dirs[j] = tmp;
    }
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!isEmpty(this.get(nx, ny))) continue;
      if (this.touchesTypes(nx, ny, supports)) {
        this.set(nx, ny, VINE);
        return;
      }
    }
  }

  private updateLiquid(x: number, y: number, id: ElementId) {
    if (id === CEMENT) {
      const i = this.idx(x, y);
      if (this.life[i] > 0) {
        this.life[i]--;
        if (this.life[i] <= 0) {
          this.set(x, y, CONCRETE);
          return;
        }
      } else {
        this.set(x, y, CONCRETE);
        return;
      }
    }
    if (this.moveTo(x, y, x, y + 1)) return;
    const dir = Math.random() < 0.5 ? -1 : 1;
    // honey moves slower sideways
    const sideChance = id === HONEY ? 0.35 : 1;
    if (this.moveTo(x, y, x + dir, y + 1)) return;
    if (this.moveTo(x, y, x - dir, y + 1)) return;
    if (Math.random() < sideChance) {
      if (this.moveTo(x, y, x + dir, y)) return;
      if (this.moveTo(x, y, x - dir, y)) return;
    }
    this.reactNeighbors(x, y, id);
  }

  step() {
    const leftToRight = Math.random() < 0.5;
    for (let y = this.h - 1; y >= 0; y--) {
      if (leftToRight) {
        for (let x = 0; x < this.w; x++) this.updateCell(x, y);
      } else {
        for (let x = this.w - 1; x >= 0; x--) this.updateCell(x, y);
      }
    }
  }

  private updateCell(x: number, y: number) {
    const id = this.get(x, y);
    if (
      id === EMPTY ||
      id === WALL ||
      id === STONE ||
      id === GLASS ||
      id === BRICK ||
      id === CONCRETE ||
      id === METAL
    ) {
      if (id === STONE || id === GLASS || id === BRICK || id === CONCRETE || id === METAL) {
        this.reactNeighbors(x, y, id);
      }
      return;
    }
    if (id === WAX || id === RUBBER) {
      this.reactNeighbors(x, y, id);
      return;
    }
    if (id === FUNGUS) {
      this.updateFungus(x, y);
      return;
    }
    if (id === VINE) {
      this.updateVine(x, y);
      return;
    }
    if (id === FLOWER) {
      this.updateFlower(x, y);
      return;
    }
    if (id === POLLEN) {
      this.updatePollen(x, y);
      return;
    }
    if (id === BAMBOO) {
      this.updateBamboo(x, y);
      return;
    }
    if (id === MUSHROOM) {
      this.updateMushroom(x, y);
      return;
    }
    if (id === ROOTS) {
      this.updateRoots(x, y);
      return;
    }
    if (id === BUG) {
      this.updateBug(x, y);
      return;
    }
    if (id === VIRUS) {
      this.updateVirus(x, y);
      return;
    }
    const kind = ELEMENT_MAP.get(id)?.kind;
    if (kind === "powder") this.updatePowder(x, y, id);
    else if (kind === "liquid") this.updateLiquid(x, y, id);
    else if (kind === "gas") this.updateGas(x, y, id);
    else if (kind === "energy") this.updateFire(x, y, id);
    else if (kind === "life") this.updatePlant(x, y);
    else if (kind === "solid") this.reactNeighbors(x, y, id);
  }

  /** 写入 RGBA buffer，长度 w*h*4 */
  blit(rgba: Uint8ClampedArray) {
    const n = this.w * this.h;
    for (let i = 0; i < n; i++) {
      const id = this.grid[i];
      let [r, g, b] = colorOf(id);
      // flicker fire / lightning / plasma
      if (id === FIRE || id === SPARK || id === LIGHTNING || id === PLASMA) {
        const f = 0.75 + Math.random() * 0.35;
        r = Math.min(255, r * f);
        g = Math.min(255, g * f);
        if (id === LIGHTNING || id === PLASMA) b = Math.min(255, b * f);
      }
      const o = i * 4;
      rgba[o] = r;
      rgba[o + 1] = g;
      rgba[o + 2] = b;
      rgba[o + 3] = 255;
    }
  }
}
