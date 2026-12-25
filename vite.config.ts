import { type Plugin, defineConfig } from 'vite';

/** 여는 데 꼭 필요한 큰 파일 둘은 스크립트를 다 읽기 전에 받기 시작한다 */
const preload = (): Plugin => ({
  name: 'preload-baked',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (_, { bundle }) =>
      Object.keys(bundle ?? {})
        .filter((f) => /(preview|clerk)-[\w-]+\.bin$/.test(f))
        .map((f) => ({
          tag: 'link',
          attrs: { rel: 'preload', as: 'fetch', crossorigin: 'anonymous', href: `./${f}` },
          injectTo: 'head' as const,
        })),
  },
});
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.bin'],
  plugins: [preload()],
  build: { target: 'es2022', chunkSizeWarningLimit: 2000, assetsInlineLimit: 0 },
});
