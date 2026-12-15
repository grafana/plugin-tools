---
title: Query editor
description: "Build and run queries with the {{{yamlEscape pluginName}}} query editor."
keywords:
  - "{{{yamlEscape pluginName}}}"
  - data source
  - query editor
  - queries
sidebar_position: 3
---

This document explains how to use the {{{pluginName}}} query editor to build queries and visualize {{{pluginName}}} data in Grafana dashboards.

## Before you begin

- [Configure the {{{pluginName}}} data source](./configure.md).

<!-- section-brief
Fill this in: Keep the bullet above. Add a bullet for each other thing a reader needs before writing a query, such as read access to the data they query, a feature to enable on the target service or a query language to know. For access, link to the matching section of [configure](./configure.md). If there is nothing else, delete only this brief.
-->

## Editor modes

<!-- section-brief
Fill this in: An H3 for each mode the editor offers, such as a builder and a code editor, named as the editor names them. Say what each is for and when to use it, and how to switch between them. Add a screenshot of each mode when you can capture one, saved under `img/`. Never link an image that doesn't exist.

If the editor has one mode, remove this section entirely.
-->

## Query types

<!-- section-brief
Fill this in: Document the fields the editor shows, in tables with this shape:

| Field | Key | Description |
| ----- | --- | ----------- |

Use the field labels from the editor, in bold. Key is the property of the query model that stores the field, in code format, such as `queryText` or `filters.field`. Use `-` for a field the editor doesn't store. In Description, say which fields are required and their defaults and limits, and write values as stored and not as the editor labels them. If the editor has several query types or APIs, put the fields every type shares in a table first, then an H3 for each type that says when to use it and lists its own fields. Start each H3 with the line Stored as `"<prop>": "<value>"`, using the property and value that select the type, such as `"type": "candle"`. Mention any shortcut that runs the query, such as **Shift+Enter**. Take the fields and keys from the query editor component and the query type in source.

If the editor has one query type, skip the H3s, give one table of its fields and rename the heading to "Query fields".
-->

## Format the query results

<!-- section-brief
Fill this in: Describe each result format the editor can return, such as time series, table, logs or traces, and say when to use each. For each format, say what the query must return for Grafana to show it, such as a `time` column plus at least one numeric column, sorted by time, and the column order that produces several series. Take the formats from the query editor and the code that builds data frames in source.

If the editor has one result format, describe what the query must return in a paragraph without listing formats.
-->
{{#if hasBackend}}

## Macros

<!-- section-brief
Fill this in: A table of every macro the plugin expands in queries, such as `$__timeFilter`, with this shape:

| Macro | Description | Example |
| ----- | ----------- | ------- |

Macros are expanded in the backend, in the `QueryData` handler that implements `backend.QueryDataHandler`, or in code it calls. Take the macros from there, and show the syntax exactly as a reader writes it. Start with one example query that uses a macro. If a standard Grafana macro such as `$__timeGroup` doesn't work with this service, add a `> [!WARNING]` callout saying what to use instead.

If the plugin has no macros, remove this section entirely.
-->
{{/if}}

## Query examples

<!-- section-brief
Fill this in: Give realistic examples of the common query types from Query types, with an H3 for each type. If there is only one type, give examples for the jobs people use {{{pluginName}}} for instead. For each example, say what it does and show the query the way a reader enters it in the editor, using the field names and syntax the editor really accepts.

Follow each example with the query as dashboard JSON stores it, a `targets` entry in a `json` code block. Take the shape from the query model in source and from any dashboard JSON under `provisioning/dashboards/`, and replace real UIDs and credentials with placeholders. One stored example per query type is optional, so an editor with many query types doesn't get a very long page. Always give one for the most common type.

Put a stored JSON block longer than about 10 lines in a collapsible section, with a blank line after the summary and no headings inside it:

<details>
<summary>Stored query JSON</summary>

```json
{ "refId": "A" }
```

</details>
-->
