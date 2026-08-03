import { defineConfig } from "vite";
import uni from "@dcloudio/vite-plugin-uni";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni()],
  css: {
    preprocessorOptions: {
      scss: {
        // 取消 sass 废弃 API 报警（uview-plus 文档推荐）
        silenceDeprecations: ["legacy-js-api", "color-functions", "import"],
      },
    },
  },
});
