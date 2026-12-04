---
id: monorepos
title: Develop several plugins in one repository
description: Use create-plugin to scaffold and maintain a monorepo of Grafana plugins that share one configuration, one install, CI and release workflows, and a development server.
keywords:
  - grafana
  - plugins
  - plugin
  - monorepo
  - workspaces
  - create-plugin
---

# Develop several plugins in one repository

A plugin monorepo keeps several Grafana plugins, for example an app and the data source it uses, in one repository. Each plugin is still built, tested, signed, and released on its own, but the plugins share:

- One tool-managed `.config/` directory and one create-plugin version, so `update` keeps every plugin current
- One lockfile and one install
- One Grafana development server that loads every plugin
- CI and release workflows that pick up every plugin you add

Plugin monorepos work with npm, pnpm, and Yarn 2 or later. Yarn 1 isn't supported. The examples on this page use npm. If you use pnpm or Yarn, run the equivalent commands.

## Repository layout

```text
my-plugins/
├── README.md              # how to work in the repository
├── package.json           # workspaces, packageManager, tooling, and scripts that run in every plugin
├── .config/               # shared configuration, managed by create-plugin
├── docker-compose.yaml    # one Grafana that loads every plugin
├── provisioning/          # provisioning for every plugin, with file names prefixed by the plugin ID
├── .github/workflows/
├── packages/              # optional shared workspace packages
└── plugins/
    ├── myorg-myapp-app/
    └── myorg-mydatasource-datasource/
```

Each directory under `plugins/` is a complete plugin with its own `src/`, tests, `package.json`, version, and `CHANGELOG.md`.

## Create a monorepo

Run `create-plugin` with the `--monorepo` flag. It creates the monorepo's root with the shared configuration, CI workflows, and agent instructions, but no plugins yet. Pass the directory name with `--monorepo-name`, or `create-plugin` asks for one:

```shell
npx @grafana/create-plugin@latest --monorepo --monorepo-name=my-plugins
```

Then add your first plugin.

## Add a plugin

Run `create-plugin` from the root of the monorepo. It asks the usual questions about the plugin:

```shell
cd my-plugins
npx @grafana/create-plugin@latest
```

`create-plugin` creates the plugin in `plugins/<plugin-id>`, then adds it to the development server, the provisioning, and the release configuration. Then install the dependencies for every plugin from the repository root:

```shell
npm install
```

:::note

`create-plugin` won't run inside a plugin, or inside a workspace that it didn't create.

:::

## Share code between plugins

Plugins can't import code from each other. Each plugin has its own bundle, signature, and release, so the `@grafana/plugins/no-cross-plugin-imports` ESLint rule reports an error when a plugin imports another plugin's files or reaches outside its own directory with a relative path. The monorepo's shared ESLint configuration turns the rule on, and `npm run lint` and CI run it for every plugin.

Put shared code in a workspace package in `packages/` instead. A shared package exports its TypeScript source, so it has no build step. Each plugin compiles the package as part of its own build and tests, and a change to the package takes effect in every plugin that imports it:

1. Create the package, for example `packages/shared-utils`, with a `package.json` that has a `name` such as `@myorg/shared-utils`, and `main` and `types` fields that point to `./src/index.ts`.
1. Add the package as a dependency of each plugin that uses it:
   - npm: the package's version, for example `"@myorg/shared-utils": "1.0.0"`
   - pnpm and Yarn: `"@myorg/shared-utils": "workspace:*"`
1. Run the install from the repository root, then import the package by name in your plugin code.

A plugin's `typecheck` script also checks the shared files that the plugin imports. The `packages/README.md` file that `create-plugin` scaffolds has a complete example.

## Add Nx or Turborepo

The monorepo doesn't include a task runner, so scripts that run in every plugin follow the package manager's order. This is enough while plugins and shared packages need no build step. If a shared package needs its own build, for example because you publish it, or if you want caching and `affected` commands, add [Nx](https://nx.dev) or [Turborepo](https://turborepo.com) to the root. Nothing in the scaffold stops you from adding either one.

## Run commands

Run a plugin's scripts from its directory:

```shell
cd plugins/myorg-myapp-app
npm run dev
```

The root `package.json` has `build`, `typecheck`, `lint`, `test:ci`, and `e2e` scripts that run the script in every plugin:

```shell
npm run build
```

## Backend plugins

CI builds, lints, and tests the backend of each plugin that has a `Magefile.go`, the e2e tests run against a Grafana that has every plugin's backend, and a release builds the backend binaries for all platforms into the plugin archive.

To build the backends for local development, install Go and [mage](https://magefile.org/), then run this from the repository root:

```shell
npm run build:backend
```

The script runs `mage` in every plugin that has a backend. It builds for the Linux container that Docker runs on your machine, which is arm64 on Apple Silicon and amd64 on Intel, because the shared Grafana server loads the binary from each plugin's `dist/` directory. Then start or restart the server:

```shell
npm run server
```

To build one plugin's backend for every platform, run `mage -v buildAll` in the plugin directory.

### Backend development is a work in progress

The loop for changing a backend is manual today: edit the Go code, run `npm run build:backend`, and restart the server. The shared server runs Grafana only, so it doesn't:

- rebuild a backend when its code changes
- attach a debugger, such as Delve, to a backend
- share Go code between backend plugins. Each plugin has its own `go.mod`, and sharing code between them isn't tested.

Making backend development faster across several plugins is planned work. If you need something specific, open an issue in the [plugin-tools repository](https://github.com/grafana/plugin-tools/issues).

## Update the plugins

Run `update` from the repository root, or from inside any plugin:

```shell
npx @grafana/create-plugin@latest update
```

It updates the shared `.config/` directory and every plugin in one run, then installs once from the root.

## Add features with `add`

Some additions change the shared configuration, so they apply to every plugin. Others change individual plugins. To choose the plugins, pass `--plugin` with a plugin ID or directory. You can repeat the flag:

```shell
npx @grafana/create-plugin@latest add example-addition --plugin myorg-myapp-app
```

Without `--plugin`, `add` asks before it applies a plugin addition to every plugin. Pass `--yes` to skip the question.

## Provisioning

`create-plugin` merges each plugin's provisioning into the `provisioning/` directory at the root, because one Grafana loads all of it. To avoid clashes, each plugin's data source and alert rule files start with the plugin ID, and its dashboards go in a folder named after the plugin ID. The generated end-to-end tests ask for the prefixed names. If you add provisioning files yourself, follow the same naming.

## Run Grafana locally

Start the development server from the repository root:

```shell
docker compose up --build
```

The server loads every plugin's `dist/` directory and the provisioning in `provisioning/`. Build each plugin first, for example with `npm run build` from the root. Running `npm run server` from a plugin directory starts the same server.

## CI and releases

The GitHub workflows find plugins by looking for `plugins/*/src/plugin.json`, so plugins you add need no workflow changes:

- `ci.yml` builds, lints, and tests each plugin, then runs its end-to-end tests against the Grafana versions it supports.
- `release.yml` builds, signs, and publishes a plugin when you push a tag named `<plugin-id>-v<version>`, for example `myorg-myapp-app-v1.2.0`. Set the version in the plugin's `package.json` before you tag. The workflow stops if the tag's version differs from the version the plugin builds with, and it creates the GitHub release with the plugin archive attached.

To sign plugins in CI, add a `GRAFANA_ACCESS_POLICY_TOKEN` repository secret. Refer to [Sign a plugin](../publish-a-plugin/sign-a-plugin.md).

### Use the plugin CI workflows for Grafana Labs teams

Grafana Labs teams that use the reusable workflows in [`grafana/plugin-ci-workflows`](https://github.com/grafana/plugin-ci-workflows) call them once for each plugin and set these inputs:

- `plugin-directory`: the plugin's directory, for example `plugins/myorg-myapp-app`
- `dist-artifacts-prefix`: a prefix that's unique to the plugin, for example `myorg-myapp-app-`, so artifacts from several plugins don't clash
- `disable-github-release: true`: the `release.yml` workflow creates the GitHub release instead
- `docs-source-directory`: the plugin's docs directory relative to the repository root, if the plugin has docs

## Limitations

- A plugin's `tsconfig.json` doesn't set `typeRoots`, so TypeScript finds `@types` packages that the package manager hoists to the root. If a plugin sits under an unrelated project, global types from that project, such as `@types/mocha`, can clash with the plugin's types. To fix the clash, set `typeRoots` or `types` in that plugin's own `tsconfig.json`.
- `update` needs at least one plugin in the monorepo.
- Changing the shared `.config/` directory or a package in `packages/` doesn't release any plugin. Tag a plugin to release it.
- The `@grafana/plugins/no-cross-plugin-imports` rule reports imports in the plugin's source. It doesn't catch every way to reach another plugin, so refer to the [rule's README](https://github.com/grafana/plugin-tools/tree/main/packages/eslint-plugin-plugins) for what it doesn't check.

- Only the `externalize-jsx-runtime` addition runs in a monorepo. The `rspack`, `experimental-app-sdk`, `docs`, and `docs-content` additions refuse to run there yet. New plugins in a monorepo use webpack.
- The shared development server doesn't rebuild or debug backends. Refer to [Backend development is a work in progress](#backend-development-is-a-work-in-progress).
