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

Put the code in its own file. The `id` tells the component which request an answer belongs to:

```ts title="src/calculate.ts"
export interface CalculateRequest {
  id: number;
  values: number[];
}

export interface CalculateResponse {
  id: number;
  total: number;
}

self.onmessage = (event: MessageEvent<CalculateRequest>) => {
  const { id, values } = event.data;
  const response: CalculateResponse = { id, total: values.reduce((sum, value) => sum + value, 0) };
  self.postMessage(response);
};
```

Start it with `PluginWorker` instead of `Worker`:

```tsx title="src/components/Total.tsx"
import React, { useEffect, useRef, useState } from 'react';
import { PluginWorker } from '@grafana/plugin-worker';
import type { CalculateResponse } from '../calculate';

export function Total({ values }: { values: number[] }) {
  const [total, setTotal] = useState<number>();
  const workerRef = useRef<Worker | null>(null);
  const latestId = useRef(0);

  // Start the worker once and stop it when the component unmounts
  useEffect(() => {
    const worker = new PluginWorker(new URL('../calculate.ts', import.meta.url));
    worker.onmessage = (event: MessageEvent<CalculateResponse>) => {
      // Ignore answers to older requests
      if (event.data.id === latestId.current) {
        setTotal(event.data.total);
      }
    };
    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  // Send new data to the running worker
  useEffect(() => {
    latestId.current += 1;
    workerRef.current?.postMessage({ id: latestId.current, values });
  }, [values]);

  return <div>{total}</div>;
}
```

Don't start a new worker each time the data changes. The browser would load the worker and everything it imports again on every dashboard refresh.

Write `new URL('...', import.meta.url)` directly inside `new PluginWorker(...)`. The bundler looks for this exact pattern to find the worker file.

`@grafana/plugin-worker` is part of the build configuration in `.config`. It isn't an npm package, so don't install it.

A plain `new Worker()` fails when the plugin is served from a CDN, as in Grafana Cloud, because browsers don't start workers from another origin. `PluginWorker` starts a small local script that loads your file from the CDN.

## Send typed arrays

Send a copy of the data as a buffer, and create the typed array again in the worker:

```ts
const copy = Float64Array.from(values, (value) => value ?? NaN);
worker.postMessage(copy.buffer, [copy.buffer]);
```

`Float64Array.from` also accepts plain arrays, which data frames often contain. Missing values in a data frame are usually `null`, and a typed array would store them as `0`. The example turns them into `NaN` instead, so check for `NaN` in the worker. If `values` is always a typed array, `values.slice()` works too.

The second argument transfers the buffer to the worker, which empties the original array. Without the copy, you could remove data that other parts of Grafana still use. You can skip the copy if your code created the array, doesn't use it again, and the array covers its whole buffer.

Don't send the typed array itself. On Grafana versions that have the frontend sandbox turned on for your plugin, it arrives as an empty object.

## Limitations

- **Bundle size**: Grafana's shared modules, such as `@grafana/data` and `lodash`, don't exist in a worker. Everything the worker imports is added to its file. Importing `@grafana/data` adds several hundred KB.
- **No access to the page**: A worker can't use React, the DOM, or Grafana services such as `getBackendSrv`. Fetch the data in your component and send it to the worker.
- **Content Security Policy**: If a self-managed Grafana sets `worker-src` in its Content Security Policy, it has to include `blob:`. Otherwise the worker doesn't start and the browser console shows an error.
- **Unit tests**: Jest uses a mock that never sends a message back. To test how your component handles messages, mock `@grafana/plugin-worker` in the test.
