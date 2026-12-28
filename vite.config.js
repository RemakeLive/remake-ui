import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';

const root = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(root, 'demo/catalog-kit');

function checkCatalog() {
  return {
    name: 'check-gallery-catalog',
    enforce: 'post',
    apply: 'build',
    transform(code, id) {
      if (!id.split('?')[0].replaceAll('\\', '/').endsWith('/demo/catalog.ts')) return;
      for (const required of ['button/BaseButton.vue', 'schema-form/BaseSchemaForm.vue']) {
        if (!code.includes(required)) this.error('Missing gallery component: ' + required);
      }
    },
  };
}

function demoProxy(mode) {
  const origin = loadEnv(mode, root, 'TIKTOOLS_').TIKTOOLS_DEMO_ORIGIN;
  return {
    // Use the Pages origin that hosts the gallery. During the rename an
    // already published demo can still reference assets under its old base.
    '^/(?:remakelive-studio/demo/|TikTools-app/demo/assets/)': {
      target: origin || 'https://remakelive.github.io',
      rewrite: path => path.replace(/^\/TikTools-app\/demo\/assets\//, '/remakelive-studio/demo/assets/'),
      changeOrigin: true,
      configure(proxy) {
        proxy.on('proxyReq', request => {
          request.removeHeader('cookie');
          request.removeHeader('authorization');
        });
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [vue(), ...(mode === 'demo' ? [checkCatalog()] : [])],
  server: { proxy: demoProxy(mode) },
  cacheDir: './.vite',
  resolve: {
    alias: {
      '@': webRoot, '@catalog-ui': resolve(webRoot, 'shared/ui'), '@icons': resolve(root, 'packages/icons'),
      '@remakelive/ui/icons': resolve(root, 'packages/icons/index.ts'),
      '@remakelive/ui': resolve(root, 'src'),
    },
    dedupe: ['vue', 'vue-i18n', 'pinia', 'vue-router'],
  },
  build: mode === 'demo' ? { outDir: 'dist-demo' } : {
    lib: {
      entry: {
        index: resolve(root, 'src/index.ts'),
        advanced: resolve(root, 'src/advanced/index.ts'),
        charts: resolve(root, 'src/charts/index.ts'),
        icons: resolve(root, 'packages/icons/index.ts'),
        devtools: resolve(root, 'packages/devtools/index.ts'),
        themes: resolve(root, 'packages/themes/index.ts'),
      },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    rollupOptions: { external: ['vue'] },
  },
}));
