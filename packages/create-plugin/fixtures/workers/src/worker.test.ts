import { PluginWorker } from '@grafana/plugin-worker';

test('PluginWorker can be imported and started', () => {
  const worker = new PluginWorker(new URL('http://localhost/calculate.js'));
  expect(() => worker.postMessage(1)).not.toThrow();
});
