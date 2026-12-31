---
id: add-system-transformations
title: Add system transformations to panel plugins
description: How to register read-only transformations that Grafana applies to your panel plugin's data.
keywords:
  - grafana
  - plugins
  - plugin
  - panel
  - transformations
  - system transformations
  - data frames
---

# Add system transformations to panel plugins

A system transformation is a read-only [data transformation](https://grafana.com/docs/grafana/latest/panels-visualizations/query-transform-data/transform-data) that your panel plugin registers. Grafana applies it to the query result before your panel renders.

Use system transformations when your panel needs data in a specific shape. For example, a logs table can turn a JSON `labels` field into one field per label. Users can then apply field overrides and their own transformations to the new fields. This is not possible if you reshape the data inside your panel component.

:::warning

System transformations are in [public preview](https://grafana.com/docs/release-life-cycle/) in Grafana 14.0 and later, and the API can change. In Grafana 13.3 and 13.4, they are experimental.

In all of these versions, you must enable the `grafana.panelPluginTransformations` feature toggle. The toggle is off by default.

:::

## Before you begin

You need a panel plugin with a `module.ts` file. The plugin must build against `@grafana/data` 13.3 or later, so that TypeScript knows the API.

If you created your plugin with `create-plugin`, prepare the Docker development environment:

1. Enable the feature toggle in the `docker-compose.yaml` file of your plugin:

   ```yaml title="docker-compose.yaml"
   services:
     grafana:
       extends:
         file: .config/docker-compose-base.yaml
         service: grafana
       environment:
         GF_FEATURE_TOGGLES_ENABLE: grafana.panelPluginTransformations
   ```

2. Set `GRAFANA_VERSION` to 13.3.0 or later when you start the server:

   ```shell npm2yarn
   GRAFANA_VERSION=13.3.0 npm run server
   ```

If the Grafana version is earlier than 13.3, the examples in this guide do nothing and show no error.

## Register a transformation

Call `setSystemTransformations` on your `PanelPlugin` instance. Pass a supplier, which is a function that returns a list of transformations:

```ts title="src/module.ts"
import { DataTransformerID, PanelPlugin } from '@grafana/data';
import { MyPanel } from './components/MyPanel';

export const plugin = new PanelPlugin(MyPanel);

plugin.setSystemTransformations?.(() => [
  { id: DataTransformerID.extractFields, options: { source: 'labels', format: 'json' } },
]);
```

Each entry has the same `id` and `options` as a transformation in the dashboard JSON. To find the `options` that you need, configure the transformation in the panel editor. Then inspect the panel JSON.

Grafana does not save system transformations to the dashboard.

:::warning

Call `setSystemTransformations?.()` in its own statement, as the example shows. If you add it to the chain that you export, the panel does not load on Grafana versions before 13.3. For an explanation, refer to [Conditionally call plugin builder methods](../runtime-checks#example-conditionally-call-plugin-builder-methods).

:::

## Choose when transformations run

To control the position of each transformation, return an object with `prepend` and `append` lists:

```ts title="src/module.ts"
plugin.setSystemTransformations?.(() => ({
  prepend: [{ id: DataTransformerID.extractFields, options: { source: 'labels', format: 'json' } }],
  append: [{ id: DataTransformerID.limit, options: { limitField: 100 } }],
}));
```

Grafana runs them in this order:

```
Data source query → prepend → User transformations → append → Field overrides → Panel plugin
```

| Position  | Use it to                                                                   |
| --------- | --------------------------------------------------------------------------- |
| `prepend` | Add or reshape fields that users can then use in their own transformations. |
| `append`  | Prepare the final result, after all of the changes that users make.         |

If you return an array, Grafana treats it as `prepend`.

## Return transformations based on the data

The supplier receives the query result before any transformations run. Use it to return transformations only when the data needs them:

```ts title="src/module.ts"
plugin.setSystemTransformations?.(({ series }) => {
  const hasLabels = series.some((frame) => frame.fields.some((field) => field.name === 'labels'));

  return hasLabels ? [{ id: DataTransformerID.extractFields, options: { source: 'labels', format: 'json' } }] : [];
});
```

Grafana calls the supplier when the panel gets new data. It can also call the supplier again for the same data, for example when a user edits a transformation. Follow these rules:

- Keep the supplier fast and free of side effects. It runs as part of the data pipeline of the panel.
- Use only the `series` argument to decide what to return. Grafana does not call the supplier again when a panel option changes.
- Do not rely on the supplier for empty results. Grafana does not call it when the query returns no frames.

If the supplier throws an error, Grafana logs the error to the browser console and applies no system transformations.

### Handle data that is already transformed

A panel can use the **-- Dashboard --** data source to read the transformed data of another panel. If both panels use your plugin, the second panel receives data that your system transformations already changed. A second run on this data can add duplicate fields.

If your transformation adds fields, make sure that the supplier returns an empty list when the data already has those fields.

## What users see in the panel editor

In Grafana 14.0 and later, the query editor shows each system transformation as a locked card in the **Transformations** section. The `prepend` cards are above the transformations of the user, and the `append` cards are below them. Each card shows the name of its transformation. For a [custom transformation](#write-a-custom-transformation), it shows **Custom transformation (code defined)**.

Users cannot edit, reorder, or remove these cards.

## Write a custom transformation

If no built-in transformation does what you need, return a function instead of a configuration object.

The example uses `rxjs`, which new panel plugins do not list as a dependency. Add it to your plugin:

```shell npm2yarn
npm install rxjs@7.8.2
```

Then write the function and return it from the supplier:

```ts title="src/module.ts"
import { map } from 'rxjs';
import { CustomTransformOperator } from '@grafana/data';

const dropEmptyFrames: CustomTransformOperator = () => (source) =>
  source.pipe(map((frames) => frames.filter((frame) => frame.length > 0)));

plugin.setSystemTransformations?.(() => [dropEmptyFrames]);
```

Return new frames. Do not change the input frames. Grafana can run the function again on the same data, and each run repeats the change. For example, a function that adds a field to an input frame adds a duplicate field on each run.

## Limitations

- System transformations run only in dashboards, including in library panels and repeated panels. Explore, alert rule previews, and visualization suggestions show your panel with untransformed data.
- System transformations apply only to series. Grafana ignores a system transformation with a different `topic`, such as annotations.
- Grafana does not replace dashboard variables, such as `$region`, in the `options` of a system transformation. A few transformations, such as **Format time**, replace variables in their own `options`.
- In Grafana 13.3 and 13.4, the panel editor does not show system transformations, and transformation editors do not list the fields that they add.

:::note

Your panel can always receive untransformed data: outside dashboards, on older Grafana versions, or when the feature toggle is off. [Validate the data](./work-with-transformations#validate-data-before-using-it) in your panel component. If the fields that you need are missing, show a helpful message or a fallback.

:::

## Support older Grafana versions

Grafana provides the `PanelPlugin` class at runtime, and `setSystemTransformations` does not exist before Grafana 13.3. If your plugin supports older versions, make sure that the method exists before you call it. For the correct pattern, refer to [Conditionally call plugin builder methods](../runtime-checks#example-conditionally-call-plugin-builder-methods).

If your panel cannot work without system transformations, set the minimum Grafana version in `plugin.json`:

```json title="src/plugin.json"
{
  "dependencies": {
    "grafanaDependency": ">=13.3.0"
  }
}
```

This does not guarantee that the transformations run, because the feature toggle can still be off.

## Test your transformations

1. Enable the feature toggle and add your panel to a dashboard.
2. Open the panel menu and click **Inspect > Data**.
3. Expand **Data options** and turn on **Apply panel transformations**. Make sure that the data has the shape that you expect.
4. Turn off the feature toggle, restart Grafana, and reload the dashboard. Make sure that your panel still renders or shows a helpful message.
5. If you support Grafana versions before 13.3, load the plugin in one of them. Make sure that the panel still loads.
