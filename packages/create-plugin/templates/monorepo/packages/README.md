# Shared packages

Put code that several plugins use in a workspace package in this directory, for example `packages/shared-utils`.

Plugins can't import code from each other directly. Each plugin is bundled, signed and shipped on its own, so the `@grafana/plugins/no-cross-plugin-imports` ESLint rule reports an error if a plugin reaches into another plugin, or outside its own directory by relative path. Shared code goes through a workspace package instead:

1. Create the package, for example `packages/shared-utils/package.json`. It exports its TypeScript source, so there is no build step:

   ```json
   {
     "name": "@myorg/shared-utils",
     "version": "1.0.0",
     "private": true,
     "main": "./src/index.ts",
     "types": "./src/index.ts",
     "scripts": {
       "typecheck": "tsc --noEmit"
     }
   }
   ```

2. Add a `tsconfig.json` next to it that extends the same base as the plugins, so the package and the plugins check the code with the same compiler options:

   ```json
   {
     "extends": "@grafana/tsconfig",
     "compilerOptions": { "noEmit": true },
     "include": ["src"]
   }
   ```

3. Add the package as a dependency of each plugin that uses it, then install from the repository root:
   - npm: `"@myorg/shared-utils": "1.0.0"`
   - pnpm and yarn: `"@myorg/shared-utils": "workspace:*"`
4. Import it by name, for example `import { formatValue } from '@myorg/shared-utils';`.

Each plugin compiles the package's source as part of its own build and tests, so a change to the package takes effect in every plugin that imports it without building the package first. A plugin's `typecheck` also checks the shared files it imports, using the plugin's compiler options. The package's own `typecheck` script covers files that no plugin imports yet.

This works for code that stays in this repository. If a package needs its own build step, for example because you publish it, build it before the plugins that use it. npm runs workspace scripts in the order of the `workspaces` list, not in dependency order, so use a task runner such as [Nx](https://nx.dev) or [Turborepo](https://turborepo.com) to order the builds.

Packages in this directory are not plugins, so create-plugin doesn't update them.
