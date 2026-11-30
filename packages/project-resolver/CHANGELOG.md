# Changelog

## [0.0.4](https://github.com/nadlejs/nadle/compare/project-resolver/v0.0.3...project-resolver/v0.0.4) (2026-11-30)


### Features

* Validate alias config keys against known workspaces ([#701](https://github.com/nadlejs/nadle/issues/701)) ([6868b1d](https://github.com/nadlejs/nadle/commit/6868b1d78394072e647112636fac77a56781c103))


### Bug Fixes

* Export TaskIdentifier as a type only in the published types ([7f0ea10](https://github.com/nadlejs/nadle/commit/7f0ea10cd50519b0292ed142459d9e35970ea647))
* Find local tools from ExecTask, workspaces without a lockfile, and explain unsupported environments ([#815](https://github.com/nadlejs/nadle/issues/815)) ([6f672ac](https://github.com/nadlejs/nadle/commit/6f672ac40d59918e3fbf4bcfc1d449e4a00f4828))
* Ignore workspace pattern matching the project root ([#702](https://github.com/nadlejs/nadle/issues/702)) ([3a6d959](https://github.com/nadlejs/nadle/commit/3a6d9592ed837bb6e1d5c2ad358f69ba2ceaf49c))


### Performance

* Load heavy modules only when a run needs them ([#848](https://github.com/nadlejs/nadle/issues/848)) ([b3564f4](https://github.com/nadlejs/nadle/commit/b3564f4e074eac7faacde1da1685c2df295264e9))


### Internal

* **deps:** Bump the minor-updates group across 1 directory with 7 updates ([#616](https://github.com/nadlejs/nadle/issues/616)) ([1d2791d](https://github.com/nadlejs/nadle/commit/1d2791dec488b4df5b7ea3e45877c5dd5f7dcba1))
* Type against Node 22, the oldest supported version ([bb4b04e](https://github.com/nadlejs/nadle/commit/bb4b04e201266d4f31374f70ed70ae53a34820e4))

## [0.0.3](https://github.com/nadlejs/nadle/compare/project-resolver/v0.0.2...project-resolver/v0.0.3) (2026-06-12)


### Bug Fixes

* Resolve workspace dependencies in published packages ([#625](https://github.com/nadlejs/nadle/issues/625)) ([4cba337](https://github.com/nadlejs/nadle/commit/4cba3378a8b6643d9d95a4f94191766f129df120))

## [0.0.2](https://github.com/nadlejs/nadle/compare/project-resolver/v0.0.1...project-resolver/v0.0.2) (2026-06-12)


### Features

* Fall back to closest package.json as project root ([#592](https://github.com/nadlejs/nadle/issues/592)) ([861aaae](https://github.com/nadlejs/nadle/commit/861aaae9340a500e05c48ea9225bf0bea5aceaa1))
* Introduce project-resolver package, enhance language server workspace discovery, and cross-workspace LSP logic ([#541](https://github.com/nadlejs/nadle/issues/541)) ([cb267ca](https://github.com/nadlejs/nadle/commit/cb267ca06a6e782aad8d903271e74b8dfd12e485))


### Bug Fixes

* Detect package manager from lockfile in single-package repos ([#548](https://github.com/nadlejs/nadle/issues/548)) ([0a3bf36](https://github.com/nadlejs/nadle/commit/0a3bf3679c6d95dba8f5cbc58920abe93cd8d4cf))
* Repair CI fallout from bin shim removal and pnpm 11 ([#622](https://github.com/nadlejs/nadle/issues/622)) ([1286458](https://github.com/nadlejs/nadle/commit/12864584ac8ef541bfa38b91ca916a5bcf2187c0))


### Internal

* **deps:** Bump the minor-updates group across 1 directory with 29 updates ([#581](https://github.com/nadlejs/nadle/issues/581)) ([367ba74](https://github.com/nadlejs/nadle/commit/367ba74b2ff9a679826b5d42e14ce957bd4bfd11))
* Minimal package scripts, tighter task caching, and shim-free bins ([#620](https://github.com/nadlejs/nadle/issues/620)) ([5955d4b](https://github.com/nadlejs/nadle/commit/5955d4b4ff167a3cf2a675fbcef2966a68072601))
* Unify build pipeline - single compile, bundle, and test entry points at root ([#618](https://github.com/nadlejs/nadle/issues/618)) ([809fc6e](https://github.com/nadlejs/nadle/commit/809fc6e4ffe9e24d639a785e396474fecabe33e2))
* Upgrade pnpm to 11 ([#621](https://github.com/nadlejs/nadle/issues/621)) ([8ca0d9c](https://github.com/nadlejs/nadle/commit/8ca0d9c0acdf12505d9daeb52e419f755584b6ed))
* Use tsgo (TypeScript native preview) for build and typecheck ([#617](https://github.com/nadlejs/nadle/issues/617)) ([b87bc1a](https://github.com/nadlejs/nadle/commit/b87bc1a2577b17354d46c4d8097db31f12c6fae3))
