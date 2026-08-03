<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";
import { bootstrapStores } from "@/stores/bootstrap";
import AppDialog from "@/components/AppDialog.vue";

function loadUviewIconFont() {
  // 微信小程序：用本地字体，避免远程 CDN / 游客模式导致图标空白
  // #ifdef MP-WEIXIN
  uni.loadFontFace({
    global: true,
    family: "uicon-iconfont",
    source: 'url("/static/fonts/uicon-iconfont.ttf")',
    success: () => console.log("uicon font loaded"),
    fail: (err) => {
      console.warn("uicon local font fail, try remote", err);
      uni.loadFontFace({
        global: true,
        family: "uicon-iconfont",
        source:
          'url("https://at.alicdn.com/t/font_2225171_8kdcwk4po24.ttf")',
      });
    },
  });
  // #endif
}

onLaunch(() => {
  bootstrapStores();
  loadUviewIconFont();
  console.log("App Launch");
});
onShow(() => {
  console.log("App Show");
});
onHide(() => {
  console.log("App Hide");
});
</script>

<template>
  <AppDialog />
</template>

<style lang="scss">
@import "uview-plus/index.scss";
@import "@/styles/index.scss";

/* H5 / 部分端补充字体声明，保证图标可见 */
/* #ifndef MP-WEIXIN */
@font-face {
  font-family: "uicon-iconfont";
  src: url("/static/fonts/uicon-iconfont.ttf") format("truetype");
}
/* #endif */

/* 全局：居中弹层 / ActionSheet 统一圆角 */
.u-popup__content {
  border-radius: 24rpx !important;
  overflow: hidden;
}
.u-action-sheet {
  border-top-left-radius: 24rpx !important;
  border-top-right-radius: 24rpx !important;
  overflow: hidden;
}
</style>
