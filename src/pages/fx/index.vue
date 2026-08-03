<template>
  <view class="fx-page" :style="pageStyle">
    <view class="hint">选元素后，在黑色区域按住拖动绘制</view>

    <view class="stage" :style="stageStyle">
      <canvas type="2d" id="sandCanvas" class="canvas" />
      <!-- 微信小程序 canvas 触摸不稳定，用覆盖层接收手势 -->
      <view
        class="touch-layer"
        @touchstart.stop.prevent="onTouch"
        @touchmove.stop.prevent="onTouch"
        @touchend.stop.prevent="onTouchEnd"
        @touchcancel.stop.prevent="onTouchEnd"
      />
      <view class="hud">
        <text>{{ pixelCount }} px</text>
        <text>{{ ready ? (paused ? "已暂停" : "模拟中") : "初始化…" }}</text>
      </view>
    </view>

    <view class="controls">
      <view class="toolbar">
        <view class="tool" :class="{ on: tool === 'draw' }" @click="tool = 'draw'">绘制</view>
        <view class="tool" :class="{ on: tool === 'erase' }" @click="tool = 'erase'">擦除</view>
        <view class="tool" @click="togglePause">{{ paused ? "继续" : "暂停" }}</view>
        <view class="tool danger" @click="onClear">清空</view>
        <view class="tool" :class="{ on: brush === 1 }" @click="brush = 1">细</view>
        <view class="tool" :class="{ on: brush === 2 }" @click="brush = 2">中</view>
        <view class="tool" :class="{ on: brush === 4 }" @click="brush = 4">粗</view>
      </view>

      <scroll-view scroll-x class="cats" :show-scrollbar="false">
        <view class="row-inner">
          <view
            v-for="c in categories"
            :key="c"
            class="cat"
            :class="{ on: category === c }"
            @click="category = c"
          >{{ c }}</view>
        </view>
      </scroll-view>

      <scroll-view scroll-x class="elems" :show-scrollbar="false">
        <view class="row-inner">
          <view
            v-for="e in visibleElements"
            :key="e.id"
            class="elem"
            :class="{ on: selected === e.id }"
            @click="selectElem(e.id)"
          >
            <view class="swatch" :style="{ background: rgb(e.color) }" />
            <text class="ename">{{ e.name }}</text>
          </view>
        </view>
      </scroll-view>
    </view>
    <AppDialog />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onMounted, onUnmounted, ref, watch } from "vue";
import { onHide, onReady, onShow } from "@dcloudio/uni-app";
import {
  CATEGORIES,
  EMPTY,
  selectableElements,
  type ElementId,
} from "@/services/sandbox/elements";
import { SandEngine } from "@/services/sandbox/engine";
import { showModal } from "@/services/dialog";
import AppDialog from "@/components/AppDialog.vue";

const GW = 96;
const GH = 148;

const engine = new SandEngine(GW, GH);
const categories = CATEGORIES;
const category = ref("粉末");
const selected = ref<ElementId>(1);
const tool = ref<"draw" | "erase">("draw");
const brush = ref(2);
const paused = ref(false);
const pixelCount = ref(0);
const ready = ref(false);
const pageStyle = ref<Record<string, string>>({});
const stageStyle = ref<Record<string, string>>({});

const visibleElements = computed(() =>
  selectableElements().filter((e) => e.category === category.value)
);

const instance = getCurrentInstance();
const proxy = instance?.proxy as any;

let ctx: any = null;
let imageData: ImageData | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let layerW = 1;
let layerH = 1;
let alive = true;
let initTries = 0;

function rgb(c: [number, number, number]) {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function selectElem(id: ElementId) {
  selected.value = id;
  tool.value = "draw";
}

function togglePause() {
  paused.value = !paused.value;
}

function onClear() {
  showModal({
    title: "清空沙盘",
    content: "确定清空当前所有像素？",
    success: (res) => {
      if (res.confirm) {
        engine.clear();
        render();
        countPixels();
      }
    },
  });
}

function countPixels() {
  let n = 0;
  for (let i = 0; i < engine.grid.length; i++) if (engine.grid[i]) n++;
  pixelCount.value = n;
}

function paintByLocal(lx: number, ly: number) {
  const x = Math.floor((lx / layerW) * GW);
  const y = Math.floor((ly / layerH) * GH);
  const id = tool.value === "erase" ? EMPTY : selected.value;
  engine.paint(x, y, id, brush.value);
  render();
}

function refreshLayerSize(done?: () => void) {
  uni
    .createSelectorQuery()
    .in(proxy)
    .select(".touch-layer")
    .boundingClientRect()
    .exec((res: any) => {
      const rect = res?.[0];
      if (rect?.width && rect?.height) {
        layerW = rect.width;
        layerH = rect.height;
      }
      done?.();
    });
}

/** 按窗口高度扣掉提示区、底部控件与 iOS 安全区，显式给舞台高度 */
function layoutStage(done?: () => void) {
  const sys = uni.getSystemInfoSync();
  const winH = sys.windowHeight || 600;
  const inset = Math.max(0, sys.safeAreaInsets?.bottom ?? 0);
  const platform = String(sys.platform || sys.system || "").toLowerCase();
  const isIOS = platform.includes("ios") || platform.includes("iphone");
  // iOS 全面屏：至少留一点底距，避免元素栏贴 tabBar / 被裁切
  const safeBottom = Math.max(inset, isIOS ? uni.upx2px?.(24) ?? 12 : 0);
  pageStyle.value = {
    height: `${winH}px`,
    paddingBottom: `${safeBottom}px`,
    boxSizing: "border-box",
  };

  setTimeout(() => {
    uni
      .createSelectorQuery()
      .in(proxy)
      .select(".hint")
      .boundingClientRect()
      .select(".controls")
      .boundingClientRect()
      .exec((res: any) => {
        const hintH = res?.[0]?.height ?? 28;
        const controlsH = res?.[1]?.height ?? 200;
        const gap = uni.upx2px?.(24) ?? 12;
        const usable = winH - safeBottom;
        const h = Math.max(160, Math.floor(usable - hintH - controlsH - gap));
        stageStyle.value = { height: `${h}px` };
        setTimeout(() => refreshLayerSize(done), 16);
      });
  }, 32);
}

function onTouch(e: any) {
  if (!ready.value) return;
  const t = e.touches?.[0] || e.changedTouches?.[0];
  if (!t) return;

  // 覆盖层上的相对坐标：优先 detail / x,y（小程序），再退回 client
  let lx = typeof t.x === "number" ? t.x : NaN;
  let ly = typeof t.y === "number" ? t.y : NaN;

  if (!Number.isFinite(lx) || !Number.isFinite(ly)) {
    // 用 client 与图层 rect 换算
    uni
      .createSelectorQuery()
      .in(proxy)
      .select(".touch-layer")
      .boundingClientRect()
      .exec((res: any) => {
        const rect = res?.[0];
        if (!rect) return;
        layerW = rect.width || layerW;
        layerH = rect.height || layerH;
        const cx = t.clientX ?? t.pageX ?? 0;
        const cy = t.clientY ?? t.pageY ?? 0;
        paintByLocal(cx - rect.left, cy - rect.top);
      });
    return;
  }

  paintByLocal(lx, ly);
}

function onTouchEnd() {
  countPixels();
}

function render() {
  if (!ctx || !imageData) return;
  engine.blit(imageData.data as unknown as Uint8ClampedArray);
  ctx.putImageData(imageData, 0, 0);
}

function tick() {
  if (!alive || paused.value || !ready.value) return;
  engine.step();
  engine.step();
  render();
  if (Math.random() < 0.15) countPixels();
}

function startLoop() {
  if (timer) clearInterval(timer);
  timer = setInterval(tick, 33);
}

function initCanvas() {
  initTries++;
  if (initTries > 40) {
    uni.showToast({ title: "画布初始化失败", icon: "none" });
    return;
  }

  uni
    .createSelectorQuery()
    .in(proxy)
    .select("#sandCanvas")
    .fields({ node: true, size: true })
    .exec((res: any) => {
      const info = res?.[0];
      if (!info?.node) {
        setTimeout(initCanvas, 60);
        return;
      }

      const canvas = info.node;
      // 内部像素 = 网格；CSS 负责放大显示
      canvas.width = GW;
      canvas.height = GH;
      ctx = canvas.getContext("2d");
      if (!ctx) {
        setTimeout(initCanvas, 60);
        return;
      }

      // 部分端 createImageData 异常时退回手工缓冲
      try {
        imageData = ctx.createImageData(GW, GH);
      } catch {
        const data = new Uint8ClampedArray(GW * GH * 4);
        imageData = { data, width: GW, height: GH } as ImageData;
      }

      engine.clear();
      // 演示：顶部落一点沙子，证明已就绪
      for (let i = 0; i < 60; i++) {
        engine.paint(28 + (i % 24), 8 + Math.floor(i / 24), 1, 1);
      }

      refreshLayerSize(() => {
        render();
        countPixels();
        ready.value = true;
        startLoop();
      });
    });
}

watch(category, () => {
  const list = visibleElements.value;
  if (list.length && !list.some((e) => e.id === selected.value)) {
    selected.value = list[0].id;
  }
});

onReady(() => {
  layoutStage(() => setTimeout(initCanvas, 50));
});

onMounted(() => {
  // H5 有时 onReady 偏早，再兜一次
  setTimeout(() => {
    if (!ready.value) {
      layoutStage(() => initCanvas());
    }
  }, 200);
  uni.onWindowResize(onWindowResize);
});

onShow(() => {
  alive = true;
  if (ready.value && !timer) startLoop();
  layoutStage();
  uni.setBackgroundColor?.({
    backgroundColor: "#0b0d12",
    backgroundColorTop: "#0b0d12",
    backgroundColorBottom: "#0b0d12",
  });
});

onHide(() => {
  alive = false;
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
});

onUnmounted(() => {
  alive = false;
  if (timer) clearInterval(timer);
  uni.offWindowResize(onWindowResize);
});

function onWindowResize() {
  layoutStage();
}
</script>

<style lang="scss" scoped>
.fx-page {
  background: #0b0d12;
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
}

.hint {
  flex-shrink: 0;
  padding: 12rpx 24rpx 0;
  font-size: 22rpx;
  color: #94a3b8;
}

.stage {
  position: relative;
  margin: 12rpx 16rpx 8rpx;
  border-radius: 20rpx;
  overflow: hidden;
  background: #0a0c10;
  border: 1rpx solid #1f2937;
  flex-shrink: 0;
  width: auto;
  box-sizing: border-box;
}

.canvas {
  width: 100%;
  height: 100%;
  display: block;
  image-rendering: pixelated;
  pointer-events: none;
}

.touch-layer {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
}

.hud {
  position: absolute;
  left: 16rpx;
  top: 12rpx;
  z-index: 3;
  display: flex;
  gap: 20rpx;
  font-size: 20rpx;
  color: #94a3b8;
  pointer-events: none;
}

.controls {
  flex-shrink: 0;
  margin-top: auto;
  padding-bottom: 8rpx;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  padding: 16rpx 16rpx 8rpx;
}

.tool {
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  background: #1e293b;
  font-size: 22rpx;
  color: #cbd5e1;
}

.tool.on {
  background: #2b6cb0;
  color: #fff;
}

.tool.danger {
  background: #3f1d1d;
  color: #feb2b2;
}

.cats,
.elems {
  white-space: nowrap;
  width: 100%;
  box-sizing: border-box;
}

.row-inner {
  display: inline-block;
  padding: 10rpx 24rpx;
  box-sizing: border-box;
}

.cat {
  display: inline-block;
  padding: 10rpx 22rpx;
  margin-right: 12rpx;
  border-radius: 12rpx;
  background: #111827;
  font-size: 22rpx;
  color: #94a3b8;
}

.cat.on {
  background: #1d4ed8;
  color: #fff;
}

.elem {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  width: 96rpx;
  margin-right: 12rpx;
  padding: 10rpx 6rpx;
  border-radius: 14rpx;
  background: #111827;
  vertical-align: top;
  border: 2rpx solid transparent;
  box-sizing: border-box;
}

.elem.on {
  border-color: #63b3ed;
  background: #0f172a;
}

.swatch {
  width: 44rpx;
  height: 44rpx;
  border-radius: 10rpx;
  margin-bottom: 8rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.12);
}

.ename {
  font-size: 20rpx;
  color: #cbd5e1;
}
</style>
