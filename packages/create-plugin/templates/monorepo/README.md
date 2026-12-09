# {{monorepoName}}

A monorepo of Grafana plugins, created with [`@grafana/create-plugin`](https://grafana.com/developers/plugin-tools/). Each plugin lives in `plugins/<plugin-id>` and is built, tested, signed and released on its own. They share one `.config`, one Grafana development server, and one lockfile.

## Get started

1. Install the dependencies from the repository root:

   ```shell
   {{packageManagerName}} install
   ```

2. Add a plugin. Run this from the repository root and answer the prompts:

   ```shell
   npx @grafana/create-plugin@latest
   ```

3. Build the plugins, then start one Grafana that loads all of them. Build the backends too if a plugin has one:

   ```shell
   {{packageManagerName}} run build
   {{packageManagerName}} run build:backend
   {{packageManagerName}} run server
   ```

   Open http://localhost:3000.

## Repository layout

```
.config/            Shared configuration, managed by create-plugin
docker-compose.yaml The shared Grafana development server
.github/            CI, e2e and release workflows for every plugin
packages/           Optional shared workspace packages
plugins/            One directory for each plugin
provisioning/       Provisioning for every plugin, prefixed with the plugin ID
```

## Scripts

Run these from the repository root to run them for every plugin, or from a plugin directory to run them for that plugin only:

- `{{packageManagerName}} run build`
- `{{packageManagerName}} run typecheck`
- `{{packageManagerName}} run lint`
- `{{packageManagerName}} run test:ci`
- `{{packageManagerName}} run e2e`

## Backend plugins

`{{packageManagerName}} run build:backend` builds the backend of every plugin that has one, with [mage](https://magefile.org/), for the architecture of the Docker container on your machine. It needs mage and Go installed.

The shared Grafana server doesn't build, rebuild or debug backends. After you change backend code, run `{{packageManagerName}} run build:backend` again and restart the server. Fast backend development across several plugins in one server is a work in progress.

## Shared code

Plugins can't import code from each other. Put shared code in a workspace package under `packages/`. Refer to [packages/README.md](./packages/README.md).

## Release a plugin

Set the plugin's version in its `package.json`, then push a tag named `<plugin-id>-v<version>`, for example `myorg-foo-panel-v1.2.0`. The release workflow builds, signs and publishes that plugin.

## Update

Update the shared configuration and every plugin from the repository root:

```shell
npx @grafana/create-plugin@latest update
```

## Learn more

- [Plugin tools documentation](https://grafana.com/developers/plugin-tools/)
- [Work with plugin monorepos](https://grafana.com/developers/plugin-tools/how-to-guides/monorepos)
