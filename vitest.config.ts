import { defineConfig } from "vitest/config";
import viteReact from "@vitejs/plugin-react";

// Config séparée de vite.config.ts : les tests n'ont besoin ni de TanStack Start, ni de Tailwind, ni du proxy.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [viteReact()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    restoreMocks: true,
  },
});
