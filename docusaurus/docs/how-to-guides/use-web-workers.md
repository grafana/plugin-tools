---
id: use-web-workers
title: Use web workers in your plugin (experimental)
sidebar_label: Use web workers (experimental)
description: How to run slow code in a web worker so your Grafana plugin doesn't freeze the page.
keywords:
  - grafana
  - plugins
  - plugin
  - web worker
  - performance
  - webassembly
---

# Use web workers in your plugin

:::warning

Web worker support is experimental. It can change or be removed in any `create-plugin` release, and we offer limited support for it.

It's only set up in plugins created with a `create-plugin` version that includes it. If your plugin has a `.config/bundler/PluginWorker.ts` file, you can use it.

:::

A [web worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API) runs code in the background, so slow calculations don't freeze Grafana. Use one for work that takes longer than about 50 ms and can't be split into smaller steps. Most plugins don't need one.

## Start a worker

Put the code in its own file:

```ts title="src/calculate.ts"
self.onmessage = (event: MessageEvent<number[]>) => {
  const total = event.data.reduce((sum, value) => sum + value, 0);
  self.postMessage(total);
};

export {};
```

Start it with `PluginWorker` instead of `Worker`, and stop it when the component unmounts:

```tsx title="src/components/Total.tsx"
import React, { useEffect, useState } from 'react';
import { PluginWorker } from '@grafana/plugin-worker';

export function Total({ values }: { values: number[] }) {
  const [total, setTotal] = useState<number>();

  useEffect(() => {
    const worker = new PluginWorker(new URL('../calculate.ts', import.meta.url));
    worker.onmessage = (event: MessageEvent<number>) => setTotal(event.data);
    worker.postMessage(values);
    return () => worker.terminate();
  }, [values]);

  return <div>{total}</div>;
}
```

Write `new URL('...', import.meta.url)` directly inside `new PluginWorker(...)`. The bundler looks for this exact pattern to find the worker file.

`@grafana/plugin-worker` is part of the build configuration in `.config`. It isn't an npm package, so don't install it.

A plain `new Worker()` fails when the plugin is served from a CDN, as in Grafana Cloud, because browsers don't start workers from another origin. `PluginWorker` starts a small local script that loads your file from the CDN.

## Limitations

- **Bundle size**: Grafana's shared modules, such as `@grafana/data` and `lodash`, don't exist in a worker. Everything the worker imports is added to its file. Importing `@grafana/data` adds several hundred KB.
- **No access to the page**: A worker can't use React, the DOM, or Grafana services such as `getBackendSrv`. Fetch the data in your component and send it to the worker.
- **Content Security Policy**: If a self-managed Grafana sets `worker-src` in its Content Security Policy, it has to include `blob:`. Otherwise the worker doesn't start and the browser console shows an error.
- **Unit tests**: Jest uses a mock that never sends a message back. To test how your component handles messages, mock `@grafana/plugin-worker` in the test.
