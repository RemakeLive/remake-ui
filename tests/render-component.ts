import vue from '@vitejs/plugin-vue';
import { afterAll, beforeAll } from 'bun:test';
import { createServer, type ViteDevServer } from 'vite';
import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';

/** Render source SFCs without a prebuilt library, browser or listening HTTP server. */
export function createComponentRenderer() {
  let vite: ViteDevServer;
  beforeAll(async () => {
    vite = await createServer({
      configFile: false,
      plugins: [vue()],
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
    });
  });
  afterAll(() => vite.close());

  return async (path: string, props: Record<string, unknown>, slots?: Record<string, unknown>) => {
    const component = await vite.ssrLoadModule(path);
    return renderToString(h(component.default, props, slots));
  };
}
