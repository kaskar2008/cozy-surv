import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// dist/sw.js = список всех файлов сборки + js/sw.js. Версия меняется вместе с любым файлом.
const offline = () => ({
  name: 'cozy-offline',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const files = Object.keys(bundle).sort();
    if (!files.includes('index.html')) this.error('sw.js: в сборке нет index.html');
    const code = readFileSync(new URL('./js/sw.js', import.meta.url), 'utf8');
    const version = createHash('sha256').update(files.join() + bundle['index.html'].source + code).digest('hex').slice(0, 12);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const VERSION = '${version}';\nconst FILES = ${JSON.stringify(files)};\n${code}` });
  },
});

// base './' — сборка работает и в корне домена, и в подпапке
export default defineConfig({
  base: './',
  plugins: [offline()],
  server: { port: 5173, host: true },
  build: { outDir: 'dist', assetsInlineLimit: 0, target: 'es2020', chunkSizeWarningLimit: 1000 },
});
