import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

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

// только для разработки: models.html хранит отмеченные варианты в models-choice.json
const modelsChoice = () => ({
  name: 'cozy-models-choice',
  apply: 'serve',
  configureServer(server) {
    const file = new URL('./models-choice.json', import.meta.url);
    server.middlewares.use('/__models-choice', (req, res) => {
      // пишем только по запросу с этого же компьютера
      if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) { res.statusCode = 403; return res.end(); }
      if (req.method !== 'POST') {
        res.setHeader('content-type', 'application/json');
        return res.end(existsSync(file) ? readFileSync(file) : '{}');
      }
      let body = '';
      req.on('data', (d) => { body += d; if (body.length > 1e5) req.destroy(); });
      req.on('end', () => {
        try {
          if (req.headers['content-type'] !== 'application/json') throw new Error('type');
          writeFileSync(file, JSON.stringify(JSON.parse(body), null, 2) + '\n');
          res.end('ok');
        } catch { res.statusCode = 400; res.end(); }
      });
    });
  },
});

// base './' — сборка работает и в корне домена, и в подпапке
export default defineConfig({
  base: './',
  plugins: [offline(), modelsChoice()],
  server: { port: 5173, host: true },
  build: { outDir: 'dist', assetsInlineLimit: 0, target: 'es2020', chunkSizeWarningLimit: 1000 },
});
