<template>
  <u-tabbar
    :value="current"
    :fixed="true"
    :placeholder="true"
    :safe-area-inset-bottom="true"
    active-color="#2B6CB0"
    inactive-color="#A0AEC0"
    @change="onChange"
  >
    <u-tabbar-item
      name="renovation"
      text="装修"
      icon="/static/tabbar/reno.png"
      active-icon="/static/tabbar/reno-active.png"
    />
    <u-tabbar-item
      name="car"
      text="爱车"
      icon="/static/tabbar/car.png"
      active-icon="/static/tabbar/car-active.png"
    />
    <u-tabbar-item
      name="mine"
      text="我的"
      icon="/static/tabbar/mine.png"
      active-icon="/static/tabbar/mine-active.png"
    />
  </u-tabbar>
</template>

<script setup lang="ts">
const props = defineProps<{
  current: "renovation" | "car" | "mine";
}>();

const pathMap: Record<string, string> = {
  renovation: "/pages/renovation/index",
  car: "/pages/car/index",
  mine: "/pages/mine/index",
};

function onChange(name: string) {
  if (name === props.current) return;
  const url = pathMap[name];
  if (!url) return;
  uni.reLaunch({ url });
}
</script>
