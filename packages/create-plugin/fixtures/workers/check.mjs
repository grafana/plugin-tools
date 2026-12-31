// Checks that a scaffolded plugin can run a web worker. Run it in the plugin's folder:
//   node <path to this file>
// It copies ./src into the plugin, runs its Jest test, builds it, and loads the build in Chromium from another
// origin. The page has a small define() that stands in for Grafana's plugin loader, so no Grafana is needed.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

const pluginDir = process.cwd();
const { chromium } = createRequire(path.join(pluginDir, 'package.json'))('@playwright/test');

cpSync(new URL('./src', import.meta.url), path.join(pluginDir, 'src'), { recursive: true });
execSync('npx jest src/worker.test.ts', { stdio: 'inherit' });
execSync('npm run build', { stdio: 'inherit' });

const serve = (handler) =>
  new Promise((resolve) => {
    const server = createServer(handler).listen(0, () =>
      resolve({ server, url: `http://localhost:${server.address().port}` })
    );
  });

const cdn = await serve((request, response) => {
  const file = path.join(pluginDir, 'dist', path.basename(new URL(request.url, 'http://localhost').pathname));
  response.writeHead(existsSync(file) ? 200 : 404, {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'text/javascript',
  });
  response.end(existsSync(file) ? readFileSync(file) : undefined);
});
const grafana = await serve((_, response) => {
  response.writeHead(200, { 'Content-Type': 'text/html' });
  response.end('<!doctype html>');
});

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(grafana.url);
  const result = await page.evaluate(async (moduleUrl) => {
    const sharedModules = {
      module: { uri: moduleUrl },
      lodash: { sum: () => 'from Grafana' },
      '@grafana/data': { dateTime: () => 'from Grafana' },
      'app/core/core_module': 'from Grafana',
    };
    const plugin = await new Promise((resolve, reject) => {
      window.define = (dependencies, factory) => {
        const missing = dependencies.filter((name) => !(name in sharedModules));
        if (missing.length > 0) {
          return reject(new Error(`Unexpected dependencies: ${missing.join()}`));
        }
        resolve({ dependencies, exports: factory(...dependencies.map((name) => sharedModules[name])) });
      };
      const script = document.createElement('script');
      script.src = moduleUrl;
      script.crossOrigin = 'anonymous';
      script.onload = () => reject(new Error('module.js did not call define()'));
      script.onerror = () => reject(new Error('module.js did not load'));
      document.head.append(script);
    });
    const worker = await Promise.race([
      plugin.exports.runWorker(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('The worker did not answer')), 15000)),
    ]);
    return { dependencies: plugin.dependencies, shared: plugin.exports.shared, worker };
  }, `${cdn.url}/module.js`);

  // The plugin is an AMD module and takes shared modules from Grafana. The worker has its own copies.
  assert.deepEqual(result.dependencies.toSorted(), ['@grafana/data', 'app/core/core_module', 'lodash', 'module']);
  assert.deepEqual(result.shared, { lodash: 'from Grafana', grafanaData: 'from Grafana', core: 'from Grafana' });
  assert.deepEqual(result.worker, { lazy: 42, lodash: 3, grafanaData: '1970-01-01T00:00:00.000Z' });
  console.log('Workers check passed');
} finally {
  await browser.close();
  cdn.server.close();
  grafana.server.close();
}
