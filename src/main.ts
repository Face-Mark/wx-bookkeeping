import { createSSRApp } from "vue";
import { createPinia } from "pinia";
import uviewPlus, { setConfig } from "uview-plus";
import App from "./App.vue";

// 优先使用本地图标字体，避免微信端远程字体加载失败导致图标空白
setConfig({
  config: {
    iconUrl: "/static/fonts/uicon-iconfont.ttf",
    loadFontOnce: true,
  },
});

export function createApp() {
  const app = createSSRApp(App);
  const pinia = createPinia();
  app.use(pinia);
  app.use(uviewPlus);
  return {
    app,
    pinia,
  };
}
