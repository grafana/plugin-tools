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

Use system transformations when your panel needs data in a specific shape. For example, a logs table can turn a JSON `labels` field into one field per label. Users can then apply field overrides and their own transformations to those new fields, which isn't possible if you reshape the data inside your panel component.

:::warning

System transformations are experimental and the API can change. They require Grafana 13.3 or later with the `grafana.panelPluginTransformations` feature toggle enabled. The toggle is off by default.

:::

## Before you begin

- You have a panel plugin with a `module.ts` entry point.
- Your plugin builds against `@grafana/data` 13.3 or later, so that TypeScript knows the API.
- The feature toggle is enabled in your development Grafana instance:

  ```ini title="grafana.ini"
  [feature_toggles]
  grafana.panelPluginTransformations = true
  ```

## Register a transformation

Call `setSystemTransformations` on your `PanelPlugin` instance. Pass a supplier function that returns a list of transformations:

```ts title="src/module.ts"
import { DataTransformerID, PanelPlugin } from '@grafana/data';
import { MyPanel } from './components/MyPanel';

export const plugin = new PanelPlugin(MyPanel);

plugin.setSystemTransformations?.(() => [
  { id: DataTransformerID.extractFields, options: { source: 'labels', format: 'json' } },
]);
```

Each entry has the same `id` and `options` as a transformation in the dashboard JSON. To find the options that you need, configure the transformation in the panel editor and then inspect the panel JSON.

Grafana doesn't save system transformations to the dashboard.

:::warning

Call `setSystemTransformations?.()` in its own statement, as the example shows. Don't add it to the chain that you export. To find out why, refer to [Support older Grafana versions](#support-older-grafana-versions).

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

The supplier receives the query result, before any transformations. Use it to return transformations only when the data needs them:

```ts title="src/module.ts"
plugin.setSystemTransformations?.(({ series }) => {
  const hasLabels = series.some((frame) => frame.fields.some((field) => field.name === 'labels'));

  return hasLabels ? [{ id: DataTransformerID.extractFields, options: { source: 'labels', format: 'json' } }] : [];
});
```

Grafana calls the supplier when the panel gets new data, and can call it again for the same data, for example when a user edits a transformation. Follow these rules:

- **Keep it fast and free of side effects.** It runs as part of the panel's data pipeline.
- **Use only the `series` argument to decide what to return.** Grafana doesn't call the supplier again when a panel option changes.
- **Don't rely on it for empty results.** Grafana doesn't call the supplier when the query returns no frames.

If the supplier throws an error, Grafana logs it to the browser console and applies no system transformations.

## Write a custom transformation

If no built-in transformation does what you need, return a function instead of a configuration object:

```ts title="src/module.ts"
import { map } from 'rxjs';
import { CustomTransformOperator } from '@grafana/data';

const dropEmptyFrames: CustomTransformOperator = () => (source) =>
  source.pipe(map((frames) => frames.filter((frame) => frame.length > 0)));

plugin.setSystemTransformations?.(() => [dropEmptyFrames]);
```

Define the function outside the supplier, as the example shows. If the supplier creates a new function on each call, Grafana can't tell that the transformation is the same one. The transformation editors then flicker each time that the data refreshes.

## Limitations

- **Dashboards only.** Explore, alert rule previews, and visualization suggestions show your panel with untransformed data.
- **Series only.** Grafana ignores system transformations with a `topic` other than `series`, such as annotations.
- **No variables in options.** Grafana doesn't replace dashboard variables such as `$region` in the options of a system transformation. A few transformations, such as **Format time**, replace variables in their own options.
- **Read-only.** Users can't edit, reorder, or remove system transformations. Grafana versions later than 13.4 show them as locked cards in the **Transformations** section of the query editor. In earlier versions, users can't see them.

:::note

Your panel can always receive untransformed data: outside dashboards, on older Grafana versions, or when the feature toggle is off. [Validate the data](./work-with-transformations#validate-data-before-using-it) in your panel component, and show a helpful message or a fallback when the fields that you need are missing.

:::

## Support older Grafana versions

Grafana provides the `PanelPlugin` class at runtime, and `setSystemTransformations` doesn't exist before Grafana 13.3. If your plugin supports older versions, check that the method exists before you call it.

Don't use optional chaining inside the exported chain:

```ts title="src/module.ts"
// Incorrect: on Grafana versions before 13.3, `plugin` is undefined and the panel doesn't load.
export const plugin = new PanelPlugin(MyPanel).setSystemTransformations?.(() => [/* ... */]);
```

Call the method in its own statement instead:

```ts title="src/module.ts"
// Correct: on Grafana versions before 13.3, the call is skipped and `plugin` is still valid.
export const plugin = new PanelPlugin(MyPanel);

plugin.setSystemTransformations?.(() => [/* ... */]);
```

If your panel can't work without system transformations, set the minimum Grafana version in `plugin.json`:

```json title="src/plugin.json"
{
  "dependencies": {
    "grafanaDependency": ">=13.3.0"
  }
}
```

This doesn't guarantee that the transformations run, because the feature toggle can still be off.

For more patterns, refer to [Manage backwards compatibility with runtime checks](../runtime-checks).

## Test your transformations

1. Enable the feature toggle and add your panel to a dashboard.
2. Open the panel menu and click **Inspect > Data**. Expand **Data options** and turn on **Apply panel transformations**. Check that the data has the shape that you expect.
3. Turn the feature toggle off and reload the dashboard. Check that your panel still renders or shows a helpful message.
4. If you support Grafana versions before 13.3, load the plugin in one of them and check that the panel still loads.
