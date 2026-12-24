import { sum } from 'lodash';
import { dateTime } from '@grafana/data';
import coreModule from 'grafana/app/core/core_module';
import { PluginWorker } from '@grafana/plugin-worker';

// The page in check.mjs provides these, so they show whether the plugin still uses Grafana's shared modules.
export const shared = { lodash: sum([1, 2]), grafanaData: dateTime(0), core: coreModule };

export const runWorker = () =>
  new Promise((resolve, reject) => {
    const worker = new PluginWorker(new URL('./calculate.ts', import.meta.url));
    worker.onmessage = (event) => resolve(event.data);
    worker.onerror = (event) => reject(new Error(event.message ?? 'The worker did not start'));
    worker.postMessage(21);
  });
