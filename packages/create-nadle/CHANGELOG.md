# create-nadle

## [0.0.6](https://github.com/nadlejs/nadle/compare/create-nadle/v0.0.5...create-nadle/v0.0.6) (2026-11-30)


### Features

* Add a wrap mode and an opt-in script rewrite to the scaffolder ([#818](https://github.com/nadlejs/nadle/issues/818)) ([b03b092](https://github.com/nadlejs/nadle/commit/b03b0929e1adedb87a7fabedb8eecbbf81c5fe7e))
* Convert script chains and keep watchers and release scripts out of the generated config ([#853](https://github.com/nadlejs/nadle/issues/853)) ([a77500b](https://github.com/nadlejs/nadle/commit/a77500b8466a026acffaa3daf60314f6978b0db9))
* Ship an agent guide and let create-nadle add it to AGENTS.md ([#839](https://github.com/nadlejs/nadle/issues/839)) ([c6e8a37](https://github.com/nadlejs/nadle/commit/c6e8a37dcede9d343db2b0e83a89cd6dd255660c))


### Bug Fixes

* Convert or wrap chained scripts in the scaffolder and list what happened to each ([#804](https://github.com/nadlejs/nadle/issues/804)) ([f639aa8](https://github.com/nadlejs/nadle/commit/f639aa83092ac69f3b3c2899a7a63f7f83242985))
* Export TaskIdentifier as a type only in the published types ([7f0ea10](https://github.com/nadlejs/nadle/commit/7f0ea10cd50519b0292ed142459d9e35970ea647))
* Find local tools from ExecTask, workspaces without a lockfile, and explain unsupported environments ([#815](https://github.com/nadlejs/nadle/issues/815)) ([6f672ac](https://github.com/nadlejs/nadle/commit/6f672ac40d59918e3fbf4bcfc1d449e4a00f4828))
* Make the README quick start and the install instructions run as written ([#805](https://github.com/nadlejs/nadle/issues/805)) ([c74dc4d](https://github.com/nadlejs/nadle/commit/c74dc4da7590270e3a3b4ddec8a65b7fa985c82e))


### Internal

* **deps-dev:** Bump @size-limit/file from 12.1.0 to 13.0.3 ([#710](https://github.com/nadlejs/nadle/issues/710)) ([93082ab](https://github.com/nadlejs/nadle/commit/93082ab81d079b5c004a402da5e85dcfc71f9959))
* **deps:** Bump postcss from 8.5.15 to 8.5.23 in the security-updates group across 1 directory ([#706](https://github.com/nadlejs/nadle/issues/706)) ([985c602](https://github.com/nadlejs/nadle/commit/985c602ccbf0eae61421e617bb3082573ff29160))
* **deps:** Bump the minor-updates group across 1 directory with 7 updates ([#616](https://github.com/nadlejs/nadle/issues/616)) ([1d2791d](https://github.com/nadlejs/nadle/commit/1d2791dec488b4df5b7ea3e45877c5dd5f7dcba1))
* Type against Node 22, the oldest supported version ([bb4b04e](https://github.com/nadlejs/nadle/commit/bb4b04e201266d4f31374f70ed70ae53a34820e4))

## [0.0.5](https://github.com/nadlejs/nadle/compare/create-nadle/v0.0.4...create-nadle/v0.0.5) (2026-06-12)


### Features

* Publish nadle-lsp as standalone npm package ([#510](https://github.com/nadlejs/nadle/issues/510)) ([4e7c4be](https://github.com/nadlejs/nadle/commit/4e7c4bec2d65ffb3ea6523e10d11a39a4b43b146))
* Rewrite create-nadle with project detection, script migration, and interactive wizard ([#549](https://github.com/nadlejs/nadle/issues/549)) ([b46fa55](https://github.com/nadlejs/nadle/commit/b46fa551c1c956baca6888a624e69d2c2766bbea))


### Bug Fixes

* Repair CI fallout from bin shim removal and pnpm 11 ([#622](https://github.com/nadlejs/nadle/issues/622)) ([1286458](https://github.com/nadlejs/nadle/commit/12864584ac8ef541bfa38b91ca916a5bcf2187c0))
* Replace welcome banner emoji with stable unicode char ([#547](https://github.com/nadlejs/nadle/issues/547)) ([706d4dd](https://github.com/nadlejs/nadle/commit/706d4ddf34c3bc35d026a2da1c696f0e7d56f6f9))


### Internal

* Add publishConfig access public to all packages ([15b1c7f](https://github.com/nadlejs/nadle/commit/15b1c7f466ecd17731b445f01b5d6d1810e4a65c))
* Consolidate build tasks and simplify tsconfig usage ([#518](https://github.com/nadlejs/nadle/issues/518)) ([37a1dc6](https://github.com/nadlejs/nadle/commit/37a1dc6917ca763f8065c19411918b4a8760a563))
* **deps-dev:** Bump knip from 5.83.1 to 6.16.1 ([#598](https://github.com/nadlejs/nadle/issues/598)) ([40659bc](https://github.com/nadlejs/nadle/commit/40659bccb71bb7d2b7c4849802e3d6c2dbd496a4))
* **deps-dev:** Bump serialize-javascript from 7.0.2 to 7.0.5 in the security-updates group across 1 directory ([#553](https://github.com/nadlejs/nadle/issues/553)) ([7d64518](https://github.com/nadlejs/nadle/commit/7d64518dc9a1185d3732a46ef8bcd37806f097f5))
* **deps-dev:** Bump size-limit from 11.2.0 to 12.1.0 ([#597](https://github.com/nadlejs/nadle/issues/597)) ([810b595](https://github.com/nadlejs/nadle/commit/810b59509fe74b0ef59015493eb69475260eb1a3))
* **deps:** Bump preferred-pm from 4.1.1 to 5.0.0 ([#576](https://github.com/nadlejs/nadle/issues/576)) ([4289fd8](https://github.com/nadlejs/nadle/commit/4289fd828aa77080d8a0b7de79797ab077d3da94))
* **deps:** Bump the minor-updates group across 1 directory with 29 updates ([#581](https://github.com/nadlejs/nadle/issues/581)) ([367ba74](https://github.com/nadlejs/nadle/commit/367ba74b2ff9a679826b5d42e14ce957bd4bfd11))
* Migrate nadle configs from ExecTask to PnpxTask ([#520](https://github.com/nadlejs/nadle/issues/520)) ([78f2ebd](https://github.com/nadlejs/nadle/commit/78f2ebd9435c182c0cfb5b2e423b53961bad80c5))
* Minimal package scripts, tighter task caching, and shim-free bins ([#620](https://github.com/nadlejs/nadle/issues/620)) ([5955d4b](https://github.com/nadlejs/nadle/commit/5955d4b4ff167a3cf2a675fbcef2966a68072601))
* Unify build pipeline - single compile, bundle, and test entry points at root ([#618](https://github.com/nadlejs/nadle/issues/618)) ([809fc6e](https://github.com/nadlejs/nadle/commit/809fc6e4ffe9e24d639a785e396474fecabe33e2))
* Upgrade pnpm to 11 ([#621](https://github.com/nadlejs/nadle/issues/621)) ([8ca0d9c](https://github.com/nadlejs/nadle/commit/8ca0d9c0acdf12505d9daeb52e419f755584b6ed))
* Use tsgo (TypeScript native preview) for build and typecheck ([#617](https://github.com/nadlejs/nadle/issues/617)) ([b87bc1a](https://github.com/nadlejs/nadle/commit/b87bc1a2577b17354d46c4d8097db31f12c6fae3))

## [0.0.4](https://github.com/nadlejs/nadle/compare/create-nadle/v0.0.3...create-nadle/v0.0.4) (2026-02-20)


### Internal

* Move workspace tasks to workspace nadle configs ([#495](https://github.com/nadlejs/nadle/issues/495)) ([28b440e](https://github.com/nadlejs/nadle/commit/28b440ee247e3d87b1b1e848d2ea2f1c5c2afe5a))

## [0.0.3](https://github.com/nadlejs/nadle/compare/create-nadle/v0.0.2...create-nadle/v0.0.3) (2026-02-20)


### Internal

* Consolidate tsconfig setup across the monorepo ([#490](https://github.com/nadlejs/nadle/issues/490)) ([1d221f1](https://github.com/nadlejs/nadle/commit/1d221f1bd74928169237ce1726ca7f5512f14187))
* **deps-dev:** Bump @size-limit/file from 11.2.0 to 12.0.0 ([#482](https://github.com/nadlejs/nadle/issues/482)) ([8af6b7c](https://github.com/nadlejs/nadle/commit/8af6b7c4f4a7dcfb69e8091850268aed1587e063))
* **deps-dev:** Bump serialize-javascript from 6.0.2 to 7.0.0 ([#399](https://github.com/nadlejs/nadle/issues/399)) ([638e674](https://github.com/nadlejs/nadle/commit/638e674327bab7577e5d4f4f68b8f5f67df9bc21))
* **deps-dev:** Bump the minor-updates group with 5 updates ([#381](https://github.com/nadlejs/nadle/issues/381)) ([6998e24](https://github.com/nadlejs/nadle/commit/6998e246464589fab6e7fe8129093a8b1eea9741))
* **deps-dev:** Bump the minor-updates group with 6 updates ([#384](https://github.com/nadlejs/nadle/issues/384)) ([dabb88b](https://github.com/nadlejs/nadle/commit/dabb88b1a9c839488a7bd798bcf6a0012be3b964))
* **deps-dev:** Bump vitest from 3.2.4 to 4.0.18 ([#450](https://github.com/nadlejs/nadle/issues/450)) ([115bd5e](https://github.com/nadlejs/nadle/commit/115bd5e6aaee28de15645b08c0d92e659bc762bf))
* **deps:** Bump the minor-updates ([#394](https://github.com/nadlejs/nadle/issues/394)) ([4171039](https://github.com/nadlejs/nadle/commit/417103902dffabbead641941746ac8ea49da8a38))
* **deps:** Bump the minor-updates group across 1 directory with 12 updates ([#380](https://github.com/nadlejs/nadle/issues/380)) ([51c18f8](https://github.com/nadlejs/nadle/commit/51c18f8e2aafbb1a00c5c2ee906bff41adc30fa3))
* **deps:** Bump the minor-updates group across 1 directory with 4 updates ([#467](https://github.com/nadlejs/nadle/issues/467)) ([7fc4bc4](https://github.com/nadlejs/nadle/commit/7fc4bc4411f816c613e720c07a1f7ed4f9175ab4))
* **deps:** Bump the minor-updates group with 7 updates ([#386](https://github.com/nadlejs/nadle/issues/386)) ([690a8cf](https://github.com/nadlejs/nadle/commit/690a8cf2814059175077e49a32e0f2bbd2047800))

## [0.0.2](https://github.com/nadlejs/nadle/compare/create-nadle/v0.0.1...create-nadle/v0.0.2) (2025-07-20)


### Features

* Introduce create-nadle package ([#373](https://github.com/nadlejs/nadle/issues/373)) ([7a0b287](https://github.com/nadlejs/nadle/commit/7a0b2877bb92c593d5a6997f475d5efcdd953d8e))

## 0.0.1

### Features

- Take the name
