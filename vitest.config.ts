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
    // `npm run coverage` : résumé dans le terminal, rapport détaillé dans coverage/index.html
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/**/*.d.ts", "src/routeTree.gen.ts"],
      reporter: ["text", "html"],
    },
  },
});
