---
title: Troubleshooting
description: "Troubleshoot the {{{yamlEscape pluginName}}} panel."
sidebar_position: 5
---

This page explains how to fix common issues when you use the {{{pluginName}}} panel. For the data the panel expects, refer to [Data formats](./data-formats.md).

<!-- section-brief
Fill this in: Never guess failures. Each symptom must come from an error, warning or empty-state message in source, a known issue in the README or other docs or a reported issue. When source holds only a few real failures, a short page is right, so don't pad it.

Replace this brief with one H2 per category that has real failures, in this order:

- `## Data errors`: the query returns data the panel can't use, such as a missing field or the wrong field type. Link to [Data formats](./data-formats.md).
- `## Option errors`: options that conflict or point at a field that doesn't exist. Link to [Options](./options.md).
- `## Rendering errors`: the panel fails to draw, draws partly or is slow with large data.

Add an H2 for another part of the panel with real failures, named after that part.

Open each H2 with one sentence on when its errors occur. Add an H3 per message the panel renders itself, named after the message in quotes as source writes it, such as `### "No numeric fields found"`. Replace each changing part with `...`. Then **Symptoms:** and a **Possible causes and solutions:** table, or a numbered **Solutions:** list for a single cause. For a real failure with no message, such as slow rendering with large data, name the H3 after what users see, without quotes.

For a failure that shows a generic Grafana message, such as "No data", add a plain H2 after the categories named after what users see, such as `## Panel shows No data`. Never quote a Grafana message as if the panel rendered it.
-->

## Get more detail about an error

To see the data the panel receives, open the panel editor, click **Query inspector** and select the **Data** tab.

For errors in the panel itself, open the developer tools in your browser and check the console.

## Get additional help

If this page doesn't solve your problem:

- Search the [Grafana community forums](https://community.grafana.com/).
- If your Grafana Cloud or Grafana Enterprise plan includes support, contact Grafana Support.

<!-- section-brief
Fill this in: Add links to the plugin's issue tracker to the list above.
-->

When you report an issue, include:

- The Grafana and plugin versions.
- The error message, with sensitive information removed.
- The steps to reproduce the issue.
- The panel options and a sample of the data it shows, with sensitive information removed.
