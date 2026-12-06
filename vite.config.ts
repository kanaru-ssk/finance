import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, type Plugin } from "vite-plus";

/**
 * CSS は Workers Assets の /style.css だけを使う。
 * クライアント環境の JavaScript と、Worker 側に出力される CSS は使われないので出力しない
 */
function onlyStyleCss(): Plugin {
  return {
    name: "only-style-css",
    enforce: "post",
    generateBundle(_, bundle) {
      const isClient = this.environment.name === "client";
      for (const [fileName, output] of Object.entries(bundle)) {
        const drop = isClient ? output.type === "chunk" : fileName.endsWith(".css");
        if (drop) delete bundle[fileName];
      }
    },
  };
}

export default defineConfig({
  plugins: [cloudflare(), onlyStyleCss()],
  environments: {
    // クライアントで動く JavaScript は無いので、クライアント環境は CSS をまとめるためだけにビルドする
    client: {
      build: {
        cssCodeSplit: false,
        rolldownOptions: {
          input: "app/views/styles.ts",
          output: { assetFileNames: "[name][extname]" },
        },
      },
    },
  },
  lint: {
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
});
