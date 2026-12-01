# nadle

## [0.6.3](https://github.com/nadlejs/nadle/compare/nadle/v0.6.2...nadle/v0.6.3) (2026-11-30)


### Bug Fixes

* Keep stdout a single json document under the agent reporter ([#872](https://github.com/nadlejs/nadle/issues/872)) ([8bd76a0](https://github.com/nadlejs/nadle/commit/8bd76a0fe8c91b02ae40d9c2850ec3cc29758881))

## [0.6.2](https://github.com/nadlejs/nadle/compare/nadle/v0.6.1...nadle/v0.6.2) (2026-11-30)


### Features

* Add status, code, hint and context to the error record ([#865](https://github.com/nadlejs/nadle/issues/865)) ([b502b9e](https://github.com/nadlejs/nadle/commit/b502b9ec31bd040a4bb271c02055df487c06b169))
* Address a workspace by package name, unique path suffix or wildcard ([#817](https://github.com/nadlejs/nadle/issues/817)) ([7e9966d](https://github.com/nadlejs/nadle/commit/7e9966d29a2e92e4f2d8fd3c31e011669525bda3))
* Drop footer IDLE rows no pending task can fill ([#752](https://github.com/nadlejs/nadle/issues/752)) ([567ab77](https://github.com/nadlejs/nadle/commit/567ab77c9b5518cf07d21718df005d4b3bb58174))
* Fan a root task out to the workspaces that register it ([#809](https://github.com/nadlejs/nadle/issues/809)) ([d262839](https://github.com/nadlejs/nadle/commit/d2628393f87e615e1da038571acc62ca326726d4))
* Give every error a structured record and validate the task graph in doctor ([#857](https://github.com/nadlejs/nadle/issues/857)) ([37f78ba](https://github.com/nadlejs/nadle/commit/37f78ba9db7121ddf5d321df350f7199dfa56cb0))
* Include dependents in affected-only runs and explain each selection ([#856](https://github.com/nadlejs/nadle/issues/856)) ([80d5415](https://github.com/nadlejs/nadle/commit/80d541555b01052f10b83ca11e9aac04e01f9796))
* Let a task opt out of implicit workspace edges ([#811](https://github.com/nadlejs/nadle/issues/811)) ([c2b2542](https://github.com/nadlejs/nadle/commit/c2b254263e8b91604c0b80a21f5a327ac9c26f89))
* Serve the agent guide offline and lead help with examples ([#866](https://github.com/nadlejs/nadle/issues/866)) ([7765fc7](https://github.com/nadlejs/nadle/commit/7765fc733a665bb58931d12f50faf311a6ff6172))
* Ship an agent guide and let create-nadle add it to AGENTS.md ([#839](https://github.com/nadlejs/nadle/issues/839)) ([c6e8a37](https://github.com/nadlejs/nadle/commit/c6e8a37dcede9d343db2b0e83a89cd6dd255660c))
* Write a machine-readable run result with --json ([#838](https://github.com/nadlejs/nadle/issues/838)) ([30e1edc](https://github.com/nadlejs/nadle/commit/30e1edc75c72c710afc41487ef466baa17a3355b))


### Bug Fixes

* Bump glob to 14 for GHSA-3g3m-2fjr-6pw4 ([#765](https://github.com/nadlejs/nadle/issues/765)) ([a341318](https://github.com/nadlejs/nadle/commit/a341318c475effd84686f5e7c27cc9b1cbfbdadc))
* Explain the colon in an invalid task name and show how to migrate script families ([#816](https://github.com/nadlejs/nadle/issues/816)) ([c376d7d](https://github.com/nadlejs/nadle/commit/c376d7d760a13c2b4e51be97e93c62b171dee7bb))
* Export TaskIdentifier as a type only in the published types ([7f0ea10](https://github.com/nadlejs/nadle/commit/7f0ea10cd50519b0292ed142459d9e35970ea647))
* Find local tools from ExecTask, workspaces without a lockfile, and explain unsupported environments ([#815](https://github.com/nadlejs/nadle/issues/815)) ([6f672ac](https://github.com/nadlejs/nadle/commit/6f672ac40d59918e3fbf4bcfc1d449e4a00f4828))
* Honor dry run in clean-cache and fail on two silent usage errors ([#863](https://github.com/nadlejs/nadle/issues/863)) ([a27a87a](https://github.com/nadlejs/nadle/commit/a27a87a5d28d47a6f3980e2c1af2ef1c9ec728f2))
* Honor negated patterns in input and output declarations and bound hashing concurrency ([#812](https://github.com/nadlejs/nadle/issues/812)) ([520ade0](https://github.com/nadlejs/nadle/commit/520ade029c4b2d836f4b00f59e3b879f6244e7b8))
* Keep captured output plain and state why a dependent reruns ([#847](https://github.com/nadlejs/nadle/issues/847)) ([d8c5c2c](https://github.com/nadlejs/nadle/commit/d8c5c2cf1db2d67034e8b2b0ee6144ebdfd1a164))
* Key dependents on the restored outputs after a cache restore ([#855](https://github.com/nadlejs/nadle/issues/855)) ([a813819](https://github.com/nadlejs/nadle/commit/a813819339f35b6e2a3010523cdda001ebf17a06))
* List every failed task in the agent reporter's closing error ([#766](https://github.com/nadlejs/nadle/issues/766)) ([68867b7](https://github.com/nadlejs/nadle/commit/68867b766556acfcdd8333a3d97dcb7b696bc10e))
* Log child process output one line per log call ([#762](https://github.com/nadlejs/nadle/issues/762)) ([5fb3171](https://github.com/nadlejs/nadle/commit/5fb3171a8fb47a1167903caddee7c14178065e7e))
* Make the README quick start and the install instructions run as written ([#805](https://github.com/nadlejs/nadle/issues/805)) ([c74dc4d](https://github.com/nadlejs/nadle/commit/c74dc4da7590270e3a3b4ddec8a65b7fa985c82e))
* Neutralize control characters in a task group name ([#869](https://github.com/nadlejs/nadle/issues/869)) ([7cc4427](https://github.com/nadlejs/nadle/commit/7cc44274c875faf20ed7525e5a7fdeb74bbbc35a))
* Neutralize control characters in text nadle did not author ([#864](https://github.com/nadlejs/nadle/issues/864)) ([5dc8f6b](https://github.com/nadlejs/nadle/commit/5dc8f6bf60951bfcb8db301c6aac496ac3ac7da6))
* Print one-line usage errors, stop calling an empty run successful, and add --strict-names ([#810](https://github.com/nadlejs/nadle/issues/810)) ([3afccda](https://github.com/nadlejs/nadle/commit/3afccdabd8e550683daee849e739f35b5ad11ddf))
* Quieter read-only commands, complete flags and values, and an opt-in task prefix for output ([#823](https://github.com/nadlejs/nadle/issues/823)) ([b9c86db](https://github.com/nadlejs/nadle/commit/b9c86db3a89ff154cf3146627207c9b104169e59))
* Restore a missing file output from the cache ([#826](https://github.com/nadlejs/nadle/issues/826)) ([4827b0e](https://github.com/nadlejs/nadle/commit/4827b0e9c9d20b980bc37144368565518985b35a))
* Settle a canceled task so the sequential walk can advance ([#770](https://github.com/nadlejs/nadle/issues/770)) ([14f9458](https://github.com/nadlejs/nadle/commit/14f945894b723d2f3cf21a25e0d53b75f76a60bb))
* Show why a task failed and report task-not-found errors once ([#806](https://github.com/nadlejs/nadle/issues/806)) ([3be9102](https://github.com/nadlejs/nadle/commit/3be91029644e951dacd80d062bdbdba8b33c37df))
* Skip excluded tasks in a root run and apply --since to --dry-run and --graph ([#819](https://github.com/nadlejs/nadle/issues/819)) ([1b20e1f](https://github.com/nadlejs/nadle/commit/1b20e1f8c97d4057a415d7fbe306dff72fbb057d))
* Stop the child processes of exec tasks when nadle is interrupted ([#820](https://github.com/nadlejs/nadle/issues/820)) ([433345d](https://github.com/nadlejs/nadle/commit/433345d5196414da99a022f426b79d8560f9742e))
* Treat a missing declared input file as absent instead of failing ([#850](https://github.com/nadlejs/nadle/issues/850)) ([099f3cf](https://github.com/nadlejs/nadle/commit/099f3cfebac9ebbb90f4f5fe4984fd31f54b2798))


### Documentation

* Add a CI guide, a status section and corrected Turborepo and Nx guides ([#808](https://github.com/nadlejs/nadle/issues/808)) ([b169a41](https://github.com/nadlejs/nadle/commit/b169a4197ed2044a95f599ad662a024125e3d688))


### Performance

* Cap the worker pool at the number of scheduled tasks ([#821](https://github.com/nadlejs/nadle/issues/821)) ([ef805a6](https://github.com/nadlejs/nadle/commit/ef805a68735cc9916eb05f80ba6c9025f70c04ab))
* Load heavy modules only when a run needs them ([#848](https://github.com/nadlejs/nadle/issues/848)) ([b3564f4](https://github.com/nadlejs/nadle/commit/b3564f4e074eac7faacde1da1685c2df295264e9))


### Internal

* Cover the pool executor and name what the single-worker default hides ([#736](https://github.com/nadlejs/nadle/issues/736)) ([9a1347f](https://github.com/nadlejs/nadle/commit/9a1347f596317e151c3f0cf9e077d88eb73bdb71))
* Delete the nadle benchmarks ([eb763de](https://github.com/nadlejs/nadle/commit/eb763de7ee49915a62b086c0820ddfdab1e7637f))
* Generate reference pages and feeds for the VitePress docs ([#773](https://github.com/nadlejs/nadle/issues/773)) ([ffd13cf](https://github.com/nadlejs/nadle/commit/ffd13cf49c422245bc962fc50344c4aac351ea7c))
* Pin the cli surface in committed key-set snapshots ([#867](https://github.com/nadlejs/nadle/issues/867)) ([0c722d4](https://github.com/nadlejs/nadle/commit/0c722d4893d67fa8aa82809daaf2de15bf32fdf5))
* Raise the nadle bundle size limit to 300 KB ([#854](https://github.com/nadlejs/nadle/issues/854)) ([f970fa2](https://github.com/nadlejs/nadle/commit/f970fa2499487b9664d069c4d6c55afaaed9e486))
* Skip the tsc failure output tests until child output is line-buffered ([4df1d4b](https://github.com/nadlejs/nadle/commit/4df1d4b6177bcda6ed30fe776ae72e71d7c7613c))
* Stop the suite from flaking under load and from rewriting snapshots ([#822](https://github.com/nadlejs/nadle/issues/822)) ([3391359](https://github.com/nadlejs/nadle/commit/3391359dbfe96079561e3a93181bed64a353e5e5))
* Switch the docs site to VitePress ([#776](https://github.com/nadlejs/nadle/issues/776)) ([ee55abd](https://github.com/nadlejs/nadle/commit/ee55abdfbea765c80e523d4d53162027dcc9098d))
* Type against Node 22, the oldest supported version ([bb4b04e](https://github.com/nadlejs/nadle/commit/bb4b04e201266d4f31374f70ed70ae53a34820e4))

## [0.6.1](https://github.com/nadlejs/nadle/compare/nadle/v0.6.0...nadle/v0.6.1) (2026-09-30)


### Features

* Add --continue to keep running after a task fails ([#737](https://github.com/nadlejs/nadle/issues/737)) ([36c37f0](https://github.com/nadlejs/nadle/commit/36c37f0e6a0221d1fd7260c2a7d05cfe082a43d7))


### Bug Fixes

* Keep relayed task output plain under the agent reporter ([#732](https://github.com/nadlejs/nadle/issues/732)) ([1da8ed0](https://github.com/nadlejs/nadle/commit/1da8ed0568da0bf758324681189fbadeaca02330))
* Let in-flight tasks settle before tearing down the pool ([#733](https://github.com/nadlejs/nadle/issues/733)) ([860c06f](https://github.com/nadlejs/nadle/commit/860c06f525a31e1d1c2d1cdd075918aed7b418ff))


### Internal

* Bootstrap on the published nadle 0.6.0 ([1342852](https://github.com/nadlejs/nadle/commit/13428520e6f9cc1e4c09ed10a040de9e410410ef))
* De-flake the no-watchable-inputs watch test ([5c84b04](https://github.com/nadlejs/nadle/commit/5c84b0471fc04a5f4b991e659e70806e5944a04e)), closes [#730](https://github.com/nadlejs/nadle/issues/730)
* **deps-dev:** Bump @size-limit/file from 12.1.0 to 13.0.3 ([#710](https://github.com/nadlejs/nadle/issues/710)) ([93082ab](https://github.com/nadlejs/nadle/commit/93082ab81d079b5c004a402da5e85dcfc71f9959))
* **deps:** Bump postcss from 8.5.15 to 8.5.23 in the security-updates group across 1 directory ([#706](https://github.com/nadlejs/nadle/issues/706)) ([985c602](https://github.com/nadlejs/nadle/commit/985c602ccbf0eae61421e617bb3082573ff29160))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @nadle/kernel bumped to 0.0.3
    * @nadle/project-resolver bumped to 0.0.4

## [0.6.0](https://github.com/nadlejs/nadle/compare/nadle/v0.5.3...nadle/v0.6.0) (2026-09-30)


### ⚠ BREAKING CHANGES

* `tasks.register` no longer accepts the positional `(name, task, optionsResolver)` overloads or the fluent `.config()` builder; `TaskConfigurationBuilder` is removed. Tasks are now registered with a single keyed spec object — `tasks.register(name, { run, options, ...config })` — with `register(name)` / `register(name, fn)` shorthands and `lazy(() => spec)` for deferred config. Migrate existing configs with the bundled codemod (`packages/nadle/scripts/codemod-register-api.ts`). ([#688](https://github.com/nadlejs/nadle/issues/688))

### Features

* --json output for read commands ([#683](https://github.com/nadlejs/nadle/issues/683)) ([a0ff881](https://github.com/nadlejs/nadle/commit/a0ff8813f640507be365284a37419e11d60d483a))
* Add onlyIf for conditional task execution ([#714](https://github.com/nadlejs/nadle/issues/714)) ([919ad73](https://github.com/nadlejs/nadle/commit/919ad73099d6406e1df8d53d6028eea47ea0f5d8))
* Cache the success verdict of inputs-only tasks ([#723](https://github.com/nadlejs/nadle/issues/723)) ([8a312ca](https://github.com/nadlejs/nadle/commit/8a312caec4e220acb9f877ddaf3cbe88a489e599))
* Keyed-spec task registration API ([#688](https://github.com/nadlejs/nadle/issues/688)) ([185f0cc](https://github.com/nadlejs/nadle/commit/185f0cc544fbec238cc6fd971165e3c853dcd538))
* --summary shows critical path and cache-miss hotspots ([#670](https://github.com/nadlejs/nadle/issues/670)) ([eb43c43](https://github.com/nadlejs/nadle/commit/eb43c4337e05f810abfc8461bc6d5ee4c02b2a4e))
* --watch re-runs tasks on input change ([#657](https://github.com/nadlejs/nadle/issues/657)) ([3450499](https://github.com/nadlejs/nadle/commit/3450499d26ea57979c5a0ea9020e17b358d51479))
* --why explains each task's cache outcome ([#654](https://github.com/nadlejs/nadle/issues/654)) ([c2fe09e](https://github.com/nadlejs/nadle/commit/c2fe09ea8cd2877cfe6a93385c0a22c6f99a79bb))
* Machine-readable capabilities command ([#682](https://github.com/nadlejs/nadle/issues/682)) ([a2ae74d](https://github.com/nadlejs/nadle/commit/a2ae74d1c6ae3176fe4fc51baab1ee9d9a6728d2))
* Memoize task config resolution for configuration avoidance ([#675](https://github.com/nadlejs/nadle/issues/675)) ([5ad7731](https://github.com/nadlejs/nadle/commit/5ad773147b46bd5fbdefe3666f27aa22b43483d3))
* Nadle --explain &lt;task&gt; statically explains a task ([#659](https://github.com/nadlejs/nadle/issues/659)) ([2882faf](https://github.com/nadlejs/nadle/commit/2882faf3a58080ecb96785a689f78b30f0f6a5ec))
* Nadle --graph prints the task dependency graph ([#653](https://github.com/nadlejs/nadle/issues/653)) ([6707100](https://github.com/nadlejs/nadle/commit/67071008217a5ddfc306d6d0de60e0d32e01981f))
* Nadle --since &lt;ref&gt; runs only affected tasks ([#662](https://github.com/nadlejs/nadle/issues/662)) ([67665df](https://github.com/nadlejs/nadle/commit/67665dfcd7bc46307567be250bce168bff804f40))
* Nadle doctor health diagnostics (#--doctor) ([cd96c88](https://github.com/nadlejs/nadle/commit/cd96c880318d0c425d0e004da8c789416e88d887))
* Per-task timeout and retries ([3249fab](https://github.com/nadlejs/nadle/commit/3249fabadabe98da1ceac36ac23a809b550e4adf))
* Plugin system (definePlugin, use, lifecycle hooks, reporters) ([#676](https://github.com/nadlejs/nadle/issues/676)) ([f0437b9](https://github.com/nadlejs/nadle/commit/f0437b9b153981942060ed2b57f0bb5e49ddcb04))
* Repro hint and downstream-skipped count on failure ([#661](https://github.com/nadlejs/nadle/issues/661)) ([95eac47](https://github.com/nadlejs/nadle/commit/95eac47c98dcfe6462cd11f8ebe1fd0add0e6ff0))
* Shell completion command ([#128](https://github.com/nadlejs/nadle/issues/128)) ([327b02e](https://github.com/nadlejs/nadle/commit/327b02e25616c2c06e88d7c8f87ece705f3c82bd))
* Structured error output for agents ([#684](https://github.com/nadlejs/nadle/issues/684)) ([db09ec0](https://github.com/nadlejs/nadle/commit/db09ec07c39f8d99d05e435d8ba925289a9c9b49))
* Surface task descriptions in shell completion ([#685](https://github.com/nadlejs/nadle/issues/685)) ([a70e094](https://github.com/nadlejs/nadle/commit/a70e094e69718acf20a7ef181611fbe21afa4bd4))
* Validate alias config keys against known workspaces ([#701](https://github.com/nadlejs/nadle/issues/701)) ([6868b1d](https://github.com/nadlejs/nadle/commit/6868b1d78394072e647112636fac77a56781c103))


### Bug Fixes

* Coerce non-string task env values to strings ([6e13bdc](https://github.com/nadlejs/nadle/commit/6e13bdcd1029a91cf655e0df62943753203761c2))
* Ignore workspace pattern matching the project root ([#702](https://github.com/nadlejs/nadle/issues/702)) ([3a6d959](https://github.com/nadlejs/nadle/commit/3a6d9592ed837bb6e1d5c2ad358f69ba2ceaf49c))
* Let tasks opt out of forced color ([#720](https://github.com/nadlejs/nadle/issues/720)) ([280a658](https://github.com/nadlejs/nadle/commit/280a65897ad3816fa5d1b10ae16f5b7816df8fcd))
* Report config load failures instead of exiting silently ([#722](https://github.com/nadlejs/nadle/issues/722)) ([55053b8](https://github.com/nadlejs/nadle/commit/55053b810b0857f589803af90fa03e4c4d8d1fe0))
* Typecheck the caching-verdict fixture against the pinned nadle ([257384e](https://github.com/nadlejs/nadle/commit/257384e1ba086b0a9003939a78139cdb8f6e5fc3))
* Warn on unrecognized task-config keys ([#721](https://github.com/nadlejs/nadle/issues/721)) ([9b1924c](https://github.com/nadlejs/nadle/commit/9b1924c49141230cb0777f63888fb4321430a984))


### Documentation

* Purge remaining old-API register samples ([bb68b65](https://github.com/nadlejs/nadle/commit/bb68b65fa0c2a874b4dcada067a4e2fe745406ec))


### Internal

* Add regression test for output-existence cache invalidation ([#630](https://github.com/nadlejs/nadle/issues/630)) ([89a01a0](https://github.com/nadlejs/nadle/commit/89a01a082732ec378cba1908f113f2a76718d8cd))
* Bump size-limit to 210 KB for the plugin system ([#677](https://github.com/nadlejs/nadle/issues/677)) ([a024448](https://github.com/nadlejs/nadle/commit/a024448d038d7c0614ef5e40825aa4495b4e237f))
* Complete skipped/todo tests and fix non-TTY empty-task crash ([#652](https://github.com/nadlejs/nadle/issues/652)) ([2a12565](https://github.com/nadlejs/nadle/commit/2a12565d1ab97ac67fc80321cbabee4ab3ab8dfc))
* Complete sub-workspace duplicate-task test ([#416](https://github.com/nadlejs/nadle/issues/416)) ([#700](https://github.com/nadlejs/nadle/issues/700)) ([e8f372b](https://github.com/nadlejs/nadle/commit/e8f372b739dda3d48e2ff8c6e219194b85e938cf))
* Deterministic graceful-cancellation test ([#651](https://github.com/nadlejs/nadle/issues/651)) ([f8508af](https://github.com/nadlejs/nadle/commit/f8508afc4b95df888c4637df1679641affd8b9fd))
* Fix help snapshot for the new --summary description ([#673](https://github.com/nadlejs/nadle/issues/673)) ([1a76703](https://github.com/nadlejs/nadle/commit/1a76703ac18e7061d1c5f784f2f0d329453e5faa))
* Prune obsolete config-key snapshots after --watch regen ([0eb5405](https://github.com/nadlejs/nadle/commit/0eb540555fd0fc82d862f8a35857029eb8e07b93))
* Redact resolved-options dump in builtin-task snapshots ([#658](https://github.com/nadlejs/nadle/issues/658)) ([66eb953](https://github.com/nadlejs/nadle/commit/66eb9531cf530b6b03a80903d59f82337e7d80d7))
* Regenerate builtin-task snapshots for --graph and --why options ([3236f56](https://github.com/nadlejs/nadle/commit/3236f56e913f6645dba13853a8855d9e8e878585))
* Self-host on keyed register API ([#693](https://github.com/nadlejs/nadle/issues/693)) ([cf38d56](https://github.com/nadlejs/nadle/commit/cf38d56cffc424a2c1a13967c7ae59a9237b7fd8))
* Skip --since git integration tests on Windows ([#663](https://github.com/nadlejs/nadle/issues/663)) ([7b92376](https://github.com/nadlejs/nadle/commit/7b923769eebb359fac29bf816650e0cc222b352e))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @nadle/kernel bumped to 0.0.3
    * @nadle/project-resolver bumped to 0.0.4

## [0.5.3](https://github.com/nadlejs/nadle/compare/nadle/v0.5.2...nadle/v0.5.3) (2026-06-12)


### Bug Fixes

* Resolve workspace dependencies in published packages ([#625](https://github.com/nadlejs/nadle/issues/625)) ([4cba337](https://github.com/nadlejs/nadle/commit/4cba3378a8b6643d9d95a4f94191766f129df120))

## [0.5.2](https://github.com/nadlejs/nadle/compare/nadle/v0.5.1...nadle/v0.5.2) (2026-06-12)


### Features

* Add @nadle/kernel shared package ([#533](https://github.com/nadlejs/nadle/issues/533)) ([417be79](https://github.com/nadlejs/nadle/commit/417be7963b9a02e979ec2781a2dfdb90a4b5e143))
* Add agent output reporter ([#586](https://github.com/nadlejs/nadle/issues/586)) ([ae0e46c](https://github.com/nadlejs/nadle/commit/ae0e46c0cab4b51b6be61c5ffce7112db55ce8ad))
* Add filter option to PnpmTask for workspace scoping ([#590](https://github.com/nadlejs/nadle/issues/590)) ([fc43435](https://github.com/nadlejs/nadle/commit/fc43435aba51eb9391976dc961ed0b476e8dc333))
* Add MoveTask and SyncTask builtin tasks ([#609](https://github.com/nadlejs/nadle/issues/609)) ([9dad1cb](https://github.com/nadlejs/nadle/commit/9dad1cb4b612e940e10212e370b5ad0900eea0a0))
* Add NadleError subclass hierarchy for catchable error types ([#582](https://github.com/nadlejs/nadle/issues/582)) ([884ad76](https://github.com/nadlejs/nadle/commit/884ad76352fc1fb0934c6fc441b3a72202f8eb5d))
* Add NodeTask builtin task for running Node.js scripts ([#521](https://github.com/nadlejs/nadle/issues/521)) ([4e2da72](https://github.com/nadlejs/nadle/commit/4e2da72fb65c6f49a7e7c003441ca00c8082c70b))
* Add NpmTask, NpxTask, and PnpxTask builtin tasks ([#519](https://github.com/nadlejs/nadle/issues/519)) ([2697846](https://github.com/nadlejs/nadle/commit/2697846710151328ca917d9df21e5e9bc1ef1dd6))
* Add ZipTask, UnzipTask, and DownloadTask builtin tasks ([#610](https://github.com/nadlejs/nadle/issues/610)) ([f215b87](https://github.com/nadlejs/nadle/commit/f215b873d3c5be04fd8c54ed30f3260623ae6356))
* Allow omitting optionsResolver for tasks with no required options ([#588](https://github.com/nadlejs/nadle/issues/588)) ([f345d3b](https://github.com/nadlejs/nadle/commit/f345d3b1445bccb0049ec6300501d4268714b503))
* Consume @nadle/kernel in eslint-plugin ([#542](https://github.com/nadlejs/nadle/issues/542)) ([dea5776](https://github.com/nadlejs/nadle/commit/dea5776beea3c329b5cf652fc1e13f01569cca3e))
* Disable footer when stdout is not a TTY ([#523](https://github.com/nadlejs/nadle/issues/523)) ([741f419](https://github.com/nadlejs/nadle/commit/741f4192646651f144e1c994194caee00a923384))
* Extract @nadle/project package and refactor nadle core ([#540](https://github.com/nadlejs/nadle/issues/540)) ([3525cbd](https://github.com/nadlejs/nadle/commit/3525cbdd4f62a22dbf9074ce1fdb7850e85256ea))
* Fixture builder and programmatic test fixture migration ([#488](https://github.com/nadlejs/nadle/issues/488)) ([10c2a61](https://github.com/nadlejs/nadle/commit/10c2a61cc7362b5d864cdb231dd8f00cae249da1))
* Implicit workspace task dependencies and root aggregation ([#524](https://github.com/nadlejs/nadle/issues/524)) ([368fc65](https://github.com/nadlejs/nadle/commit/368fc650d9953f4adc6bf11aaff2740d427d8949))
* Improve caching with dependency fingerprints, eviction, and corruption recovery ([#550](https://github.com/nadlejs/nadle/issues/550)) ([1af5dd6](https://github.com/nadlejs/nadle/commit/1af5dd6bc74482475e0917b0e3dd76045879a861))
* Introduce project-resolver package, enhance language server workspace discovery, and cross-workspace LSP logic ([#541](https://github.com/nadlejs/nadle/issues/541)) ([cb267ca](https://github.com/nadlejs/nadle/commit/cb267ca06a6e782aad8d903271e74b8dfd12e485))
* Publish nadle-lsp as standalone npm package ([#510](https://github.com/nadlejs/nadle/issues/510)) ([4e7c4be](https://github.com/nadlejs/nadle/commit/4e7c4bec2d65ffb3ea6523e10d11a39a4b43b146))
* Support CLI argument passthrough to tasks via -- separator ([#599](https://github.com/nadlejs/nadle/issues/599)) ([74bc8af](https://github.com/nadlejs/nadle/commit/74bc8afcb32d6a8ea2950729827bfedacb0103e6))
* Support selecting tasks by glob pattern ([#591](https://github.com/nadlejs/nadle/issues/591)) ([d96ddf9](https://github.com/nadlejs/nadle/commit/d96ddf99e062dfa960fa07a9c4487d097e69870a))
* Use node_modules/.cache/nadle as default cache directory ([#546](https://github.com/nadlejs/nadle/issues/546)) ([276116b](https://github.com/nadlejs/nadle/commit/276116b5dd873efdd7b470e7512d1014978f0cef))
* Validate configure() options at config-load time ([#593](https://github.com/nadlejs/nadle/issues/593)) ([3d83b63](https://github.com/nadlejs/nadle/commit/3d83b631a060cea57db2916a78d9e7950f0b59dc))


### Bug Fixes

* Detect package manager from lockfile in single-package repos ([#548](https://github.com/nadlejs/nadle/issues/548)) ([0a3bf36](https://github.com/nadlejs/nadle/commit/0a3bf3679c6d95dba8f5cbc58920abe93cd8d4cf))
* Glob once in DeleteTask so logged paths match deleted paths ([#606](https://github.com/nadlejs/nadle/issues/606)) ([462aa35](https://github.com/nadlejs/nadle/commit/462aa357992b512609f5f9c122cd1b6f07bf1f8c))
* Include env in cache key computation ([#454](https://github.com/nadlejs/nadle/issues/454)) ([6e43b53](https://github.com/nadlejs/nadle/commit/6e43b53786b6efb5bb59c99a5f6834aa0a8fd12e))
* Include sub-workspace config file in cache fingerprint ([#461](https://github.com/nadlejs/nadle/issues/461)) ([313efc6](https://github.com/nadlejs/nadle/commit/313efc6fec01c3783e92ee7e4c759fd421f4d851))
* Narrow catch clauses in cache metadata reads to ENOENT ([#459](https://github.com/nadlejs/nadle/issues/459)) ([6658206](https://github.com/nadlejs/nadle/commit/6658206e701cf405b0ab78629e034535bf6f6865))
* Prevent running count from going negative for UpToDate/FromCache tasks ([#446](https://github.com/nadlejs/nadle/issues/446)) ([5dfc947](https://github.com/nadlejs/nadle/commit/5dfc947cfcfb63051a211f9c8bdd2e8a7926daf0))
* Print only one message when running empty tasks ([#474](https://github.com/nadlejs/nadle/issues/474)) ([7281ca0](https://github.com/nadlejs/nadle/commit/7281ca02d227700affafafea5b5f4147dd54f85e))
* Remove duplicate re-export in core/index.ts ([#455](https://github.com/nadlejs/nadle/issues/455)) ([d2e87ec](https://github.com/nadlejs/nadle/commit/d2e87ec74f9f50a9fe80c72f0512255d2d170e65))
* Repair CI fallout from bin shim removal and pnpm 11 ([#622](https://github.com/nadlejs/nadle/issues/622)) ([1286458](https://github.com/nadlejs/nadle/commit/12864584ac8ef541bfa38b91ca916a5bcf2187c0))
* Replace welcome banner emoji with stable unicode char ([#547](https://github.com/nadlejs/nadle/issues/547)) ([706d4dd](https://github.com/nadlejs/nadle/commit/706d4ddf34c3bc35d026a2da1c696f0e7d56f6f9))
* Resolve workspace task workingDir relative to workspace ([#494](https://github.com/nadlejs/nadle/issues/494)) ([44434fa](https://github.com/nadlejs/nadle/commit/44434fa6f89b9df07d04ebe1e719e5a1107d0f88))


### Documentation

* Apply nadle branding with slogan and updated descriptions ([#503](https://github.com/nadlejs/nadle/issues/503)) ([91f1c07](https://github.com/nadlejs/nadle/commit/91f1c07c8b8b7dd5cb9be68cb73ab58d1a381e0a))
* Bundle spec files into HTML with spec-md ([#489](https://github.com/nadlejs/nadle/issues/489)) ([3c9092a](https://github.com/nadlejs/nadle/commit/3c9092a2e03c9396e1a689e2192459cd84bab293))
* Rewrite landing page, README, and documentation ([#475](https://github.com/nadlejs/nadle/issues/475)) ([dab47a2](https://github.com/nadlejs/nadle/commit/dab47a2de585efd784f9be484be1f57d8b466eb0))


### Performance

* Copy files concurrently in CopyTask ([#612](https://github.com/nadlejs/nadle/issues/612)) ([e5736c7](https://github.com/nadlejs/nadle/commit/e5736c7768512503b6e49079067f1534510605be))
* Run tasks in-process when max-workers is 1 ([#565](https://github.com/nadlejs/nadle/issues/565)) ([321c84e](https://github.com/nadlejs/nadle/commit/321c84e43556dc85acf5e36278dc993b06423d26))
* Skip redundant project resolution in worker threads ([24a7008](https://github.com/nadlejs/nadle/commit/24a700881d4ee5a8d5126fd19b8457c3356304c7)), closes [#428](https://github.com/nadlejs/nadle/issues/428)


### Internal

* Add code coverage with @vitest/coverage-v8 ([#472](https://github.com/nadlejs/nadle/issues/472)) ([35effad](https://github.com/nadlejs/nadle/commit/35effad12a05a2a092223001f40c35c21f8360d6))
* Add publishConfig access public to all packages ([15b1c7f](https://github.com/nadlejs/nadle/commit/15b1c7f466ecd17731b445f01b5d6d1810e4a65c))
* Add randomized parallelism ordering test ([#587](https://github.com/nadlejs/nadle/issues/587)) ([586491e](https://github.com/nadlejs/nadle/commit/586491e03b09019cef0a677ca4c4aadf6bafa5cf))
* Add typed NadleError class with errorCode property ([#457](https://github.com/nadlejs/nadle/issues/457)) ([1b859b1](https://github.com/nadlejs/nadle/commit/1b859b1a87f4f46cec48e763908826cd081b7fa9))
* Add unit tests for core components ([#465](https://github.com/nadlejs/nadle/issues/465)) ([dc38938](https://github.com/nadlejs/nadle/commit/dc38938e09e7d3403c96c23bc8a1b447d97971da))
* Add workspaceFixture() helper for workspace test fixtures ([#571](https://github.com/nadlejs/nadle/issues/571)) ([9007703](https://github.com/nadlejs/nadle/commit/9007703c82c32d5e6ca87612e4dad5d724c05f08))
* Consolidate build tasks and simplify tsconfig usage ([#518](https://github.com/nadlejs/nadle/issues/518)) ([37a1dc6](https://github.com/nadlejs/nadle/commit/37a1dc6917ca763f8065c19411918b4a8760a563))
* Consolidate tsconfig setup across the monorepo ([#490](https://github.com/nadlejs/nadle/issues/490)) ([1d221f1](https://github.com/nadlejs/nadle/commit/1d221f1bd74928169237ce1726ca7f5512f14187))
* **deps-dev:** Bump @size-limit/file from 11.2.0 to 12.0.0 ([#482](https://github.com/nadlejs/nadle/issues/482)) ([8af6b7c](https://github.com/nadlejs/nadle/commit/8af6b7c4f4a7dcfb69e8091850268aed1587e063))
* **deps-dev:** Bump @vitest/expect from 3.2.4 to 4.0.18 ([#451](https://github.com/nadlejs/nadle/issues/451)) ([eb64792](https://github.com/nadlejs/nadle/commit/eb6479219c53579e51397f465c2069fbc5d76aca))
* **deps-dev:** Bump knip from 5.83.1 to 6.16.1 ([#598](https://github.com/nadlejs/nadle/issues/598)) ([40659bc](https://github.com/nadlejs/nadle/commit/40659bccb71bb7d2b7c4849802e3d6c2dbd496a4))
* **deps-dev:** Bump serialize-javascript from 6.0.2 to 7.0.0 ([#399](https://github.com/nadlejs/nadle/issues/399)) ([638e674](https://github.com/nadlejs/nadle/commit/638e674327bab7577e5d4f4f68b8f5f67df9bc21))
* **deps-dev:** Bump serialize-javascript from 7.0.2 to 7.0.5 in the security-updates group across 1 directory ([#553](https://github.com/nadlejs/nadle/issues/553)) ([7d64518](https://github.com/nadlejs/nadle/commit/7d64518dc9a1185d3732a46ef8bcd37806f097f5))
* **deps-dev:** Bump size-limit from 11.2.0 to 12.1.0 ([#597](https://github.com/nadlejs/nadle/issues/597)) ([810b595](https://github.com/nadlejs/nadle/commit/810b59509fe74b0ef59015493eb69475260eb1a3))
* **deps-dev:** Bump the minor-updates group with 5 updates ([#381](https://github.com/nadlejs/nadle/issues/381)) ([6998e24](https://github.com/nadlejs/nadle/commit/6998e246464589fab6e7fe8129093a8b1eea9741))
* **deps-dev:** Bump the minor-updates group with 6 updates ([#384](https://github.com/nadlejs/nadle/issues/384)) ([dabb88b](https://github.com/nadlejs/nadle/commit/dabb88b1a9c839488a7bd798bcf6a0012be3b964))
* **deps-dev:** Bump ts-morph from 26.0.0 to 27.0.2 ([#400](https://github.com/nadlejs/nadle/issues/400)) ([0d1c17b](https://github.com/nadlejs/nadle/commit/0d1c17b7e5f758a34986aa1b68a8b3d5dedbe484))
* **deps-dev:** Bump ts-morph from 27.0.2 to 28.0.0 ([#577](https://github.com/nadlejs/nadle/issues/577)) ([58d9c4b](https://github.com/nadlejs/nadle/commit/58d9c4bb62ee5c2c93f43abcc89e05b5e8dad0c5))
* **deps-dev:** Bump vitest from 3.2.4 to 4.0.18 ([#450](https://github.com/nadlejs/nadle/issues/450)) ([115bd5e](https://github.com/nadlejs/nadle/commit/115bd5e6aaee28de15645b08c0d92e659bc762bf))
* **deps:** Bump find-up from 7.0.0 to 8.0.0 ([#481](https://github.com/nadlejs/nadle/issues/481)) ([dc4036a](https://github.com/nadlejs/nadle/commit/dc4036a0afa203edddcd0f0d5a8ac6bb69fb7169))
* **deps:** Bump glob from 11.0.3 to 11.1.0 in the security-updates group across 1 directory ([#404](https://github.com/nadlejs/nadle/issues/404)) ([4a750c1](https://github.com/nadlejs/nadle/commit/4a750c19c286f5d042c1736fa36fdda8b36ec1f6))
* **deps:** Bump the minor-updates ([#394](https://github.com/nadlejs/nadle/issues/394)) ([4171039](https://github.com/nadlejs/nadle/commit/417103902dffabbead641941746ac8ea49da8a38))
* **deps:** Bump the minor-updates group across 1 directory with 12 updates ([#380](https://github.com/nadlejs/nadle/issues/380)) ([51c18f8](https://github.com/nadlejs/nadle/commit/51c18f8e2aafbb1a00c5c2ee906bff41adc30fa3))
* **deps:** Bump the minor-updates group across 1 directory with 29 updates ([#581](https://github.com/nadlejs/nadle/issues/581)) ([367ba74](https://github.com/nadlejs/nadle/commit/367ba74b2ff9a679826b5d42e14ce957bd4bfd11))
* **deps:** Bump the minor-updates group across 1 directory with 4 updates ([#467](https://github.com/nadlejs/nadle/issues/467)) ([7fc4bc4](https://github.com/nadlejs/nadle/commit/7fc4bc4411f816c613e720c07a1f7ed4f9175ab4))
* **deps:** Bump the minor-updates group with 7 updates ([#386](https://github.com/nadlejs/nadle/issues/386)) ([690a8cf](https://github.com/nadlejs/nadle/commit/690a8cf2814059175077e49a32e0f2bbd2047800))
* **deps:** Bump tinypool from 1.1.1 to 2.0.0 ([#398](https://github.com/nadlejs/nadle/issues/398)) ([c3428c7](https://github.com/nadlejs/nadle/commit/c3428c76a7abb6fc0e9b560a6d4fb862069644e0))
* **deps:** Bump tinyrainbow from 2.0.0 to 3.0.3 ([#401](https://github.com/nadlejs/nadle/issues/401)) ([e059dc1](https://github.com/nadlejs/nadle/commit/e059dc1f261710392b72551cc95640e0f82cd495))
* Drop coverage job and skip spell check for changelogs ([e1c8330](https://github.com/nadlejs/nadle/commit/e1c83302a8360384e926ffe2661eba8abbbb5b49))
* Expand type-level tests for the public API ([#469](https://github.com/nadlejs/nadle/issues/469)) ([54b8876](https://github.com/nadlejs/nadle/commit/54b8876d30361956ed7670218d44e62d4ed370d9))
* Extract shared command runner for exec-based builtin tasks ([#607](https://github.com/nadlejs/nadle/issues/607)) ([d5873da](https://github.com/nadlejs/nadle/commit/d5873daef1657f4deb0bc6aa0432e896003ba93f))
* Isolate fixture-mutating tests with hashed temp copies ([#487](https://github.com/nadlejs/nadle/issues/487)) ([21f6d59](https://github.com/nadlejs/nadle/commit/21f6d594316343b273b282481d1ea4cbe1d47d89))
* Low-priority improvements ([#414](https://github.com/nadlejs/nadle/issues/414), [#422](https://github.com/nadlejs/nadle/issues/422), [#423](https://github.com/nadlejs/nadle/issues/423), [#424](https://github.com/nadlejs/nadle/issues/424), [#425](https://github.com/nadlejs/nadle/issues/425)) ([#426](https://github.com/nadlejs/nadle/issues/426)) ([9e4c26b](https://github.com/nadlejs/nadle/commit/9e4c26b10cb21a8a5b07ff4a1c8f8c40151a6039))
* Make BaseHandler an abstract class ([#456](https://github.com/nadlejs/nadle/issues/456)) ([7e667d8](https://github.com/nadlejs/nadle/commit/7e667d87f5684e082322bde59e1534dc6ae1773c))
* Migrate nadle configs from ExecTask to PnpxTask ([#520](https://github.com/nadlejs/nadle/issues/520)) ([78f2ebd](https://github.com/nadlejs/nadle/commit/78f2ebd9435c182c0cfb5b2e423b53961bad80c5))
* Minimal package scripts, tighter task caching, and shim-free bins ([#620](https://github.com/nadlejs/nadle/issues/620)) ([5955d4b](https://github.com/nadlejs/nadle/commit/5955d4b4ff167a3cf2a675fbcef2966a68072601))
* Move FileLogger from reporting to utilities layer ([#463](https://github.com/nadlejs/nadle/issues/463)) ([4adf0d7](https://github.com/nadlejs/nadle/commit/4adf0d77669e2f985d25b02ab4aa2f35475a9a27))
* Move workspace tasks to workspace nadle configs ([#495](https://github.com/nadlejs/nadle/issues/495)) ([28b440e](https://github.com/nadlejs/nadle/commit/28b440ee247e3d87b1b1e848d2ea2f1c5c2afe5a))
* Parallelize CI workflow with dependent job graph ([#522](https://github.com/nadlejs/nadle/issues/522)) ([c0ac3fe](https://github.com/nadlejs/nadle/commit/c0ac3fe1a777a6fabc93201015a287f5be0f481f))
* Parallelize file I/O in cache save/restore ([#460](https://github.com/nadlejs/nadle/issues/460)) ([e70a239](https://github.com/nadlejs/nadle/commit/e70a2395ec4e356d6627e3d0e64ec4e7e32f9541))
* Remove dead helper and extract shared fixture utilities ([#569](https://github.com/nadlejs/nadle/issues/569)) ([b15f71c](https://github.com/nadlejs/nadle/commit/b15f71c0ef426731a2859e2a0ee66996ecf9aaa7))
* Remove eslint-disable overrides for line/complexity/params limits ([#470](https://github.com/nadlejs/nadle/issues/470)) ([4629a10](https://github.com/nadlejs/nadle/commit/4629a10ecff0b6cb56c1c957df290bcbdcf1e663))
* Remove indicative console.log from test task bodies ([#545](https://github.com/nadlejs/nadle/issues/545)) ([425b9a6](https://github.com/nadlejs/nadle/commit/425b9a60aded706560cbd78523038d0879398bb1))
* Remove Logger.throw() from public API ([#468](https://github.com/nadlejs/nadle/issues/468)) ([4c0f862](https://github.com/nadlejs/nadle/commit/4c0f8624469ac17fb6d7cb49557a315b3d7ac00c))
* Replace `any` with `unknown` in source type annotations ([#471](https://github.com/nadlejs/nadle/issues/471)) ([0201413](https://github.com/nadlejs/nadle/commit/0201413dde2e159cd769b57cbae84d94f593c559))
* Replace global singleton registries with instance-scoped registries ([fa66bb2](https://github.com/nadlejs/nadle/commit/fa66bb276904c536e0a2a3c4e19a1774bf6965a1)), closes [#435](https://github.com/nadlejs/nadle/issues/435)
* Replace Nadle god object with specialized context interfaces ([#473](https://github.com/nadlejs/nadle/issues/473)) ([a847071](https://github.com/nadlejs/nadle/commit/a8470719279e96c7818b9e667dc790f6b3e381d7))
* Rewrite TaskScheduler tests as behavioral, split by concern ([#585](https://github.com/nadlejs/nadle/issues/585)) ([09fa7a0](https://github.com/nadlejs/nadle/commit/09fa7a0299ecd3a08e551fab90f3d7cf3391f94d))
* Type the worker message protocol ([#458](https://github.com/nadlejs/nadle/issues/458)) ([924273c](https://github.com/nadlejs/nadle/commit/924273cb189e44d00157b8c5e4e919a4556a08f0))
* Unify build pipeline - single compile, bundle, and test entry points at root ([#618](https://github.com/nadlejs/nadle/issues/618)) ([809fc6e](https://github.com/nadlejs/nadle/commit/809fc6e4ffe9e24d639a785e396474fecabe33e2))
* Unify result-awaiting behind a single settle() helper ([#570](https://github.com/nadlejs/nadle/issues/570)) ([b4eb0b3](https://github.com/nadlejs/nadle/commit/b4eb0b3e80fd12b2127a0d9a31e67a48cfbd5e26))
* Unify string args semantics across exec-based builtin tasks ([#613](https://github.com/nadlejs/nadle/issues/613)) ([53a5f51](https://github.com/nadlejs/nadle/commit/53a5f5102391c44b7e520c36cd6fd4cd8ce78144))
* Update snapshots ([fd592e9](https://github.com/nadlejs/nadle/commit/fd592e92901f267f12ed5efa2c563afbb58ac8b5))
* Update snapshots for task execution logs and context ([4ac6a0b](https://github.com/nadlejs/nadle/commit/4ac6a0b308d7a3f2ab35b62c4584f699e7f0bdc2))
* Update snapshots for task execution logs and context 2 ([dfb9f37](https://github.com/nadlejs/nadle/commit/dfb9f37837795736ddea865d3e45de8520227ed2))
* Upgrade pnpm to 11 ([#621](https://github.com/nadlejs/nadle/issues/621)) ([8ca0d9c](https://github.com/nadlejs/nadle/commit/8ca0d9c0acdf12505d9daeb52e419f755584b6ed))
* Use tsgo (TypeScript native preview) for build and typecheck ([#617](https://github.com/nadlejs/nadle/issues/617)) ([b87bc1a](https://github.com/nadlejs/nadle/commit/b87bc1a2577b17354d46c4d8097db31f12c6fae3))

## [0.5.1](https://github.com/nadlejs/nadle/compare/nadle/v0.5.0...nadle/v0.5.1) (2025-07-20)

### Features

* Print configuration only when using --show-config option ([#372](https://github.com/nadlejs/nadle/issues/372)) ([6a65ec9](https://github.com/nadlejs/nadle/commit/6a65ec929a17655059190ff3619d6d3436068ca5))
* Order tasks by workspaces when listing tasks ([#371](https://github.com/nadlejs/nadle/issues/371)) ([2ad717b](https://github.com/nadlejs/nadle/commit/2ad717b1f2665f5331679df8579c3c3eb3d761e0))
* Compute workspace dependencies ([#365](https://github.com/nadlejs/nadle/issues/365)) ([f55cb0e](https://github.com/nadlejs/nadle/commit/f55cb0efb4e13fae6789f8fd48b2975ef11e8195))
* Add optional --config-key to specify which config should be shown when using --show-config ([#364](https://github.com/nadlejs/nadle/issues/364)) ([145a2b5](https://github.com/nadlejs/nadle/commit/145a2b57c27b47bc38bccd64d6cffbf9618b2485))
* Add --list-workspaces option to list all available workspaces ([#361](https://github.com/nadlejs/nadle/issues/361)) ([a66d665](https://github.com/nadlejs/nadle/commit/a66d665c7e33d8bf3bd7be59f7ff8da635d230e3))

### Bug Fixes

* Footer is hidden after choosing task in interaction mode ([#359](https://github.com/nadlejs/nadle/issues/359)) ([3388989](https://github.com/nadlejs/nadle/commit/33889898d96bd6b2012fa54ef5223b173b68a76e))
* Update task selection to use task IDs in interaction mode ([#358](https://github.com/nadlejs/nadle/issues/358)) ([40b822e](https://github.com/nadlejs/nadle/commit/40b822e4e6072390057b63b43fe33316e03ffe70))

## [0.5.0](https://github.com/nadlejs/nadle/compare/v0.4.0...v0.5.0) (2025-07-16)


### ⚠ BREAKING CHANGES

* rename configurations to options ([#296](https://github.com/nadlejs/nadle/issues/296))

### Features

* Add --summary to show top slowest tasks after execution ([#291](https://github.com/nadlejs/nadle/issues/291)) ([b646351](https://github.com/nadlejs/nadle/commit/b646351b09d5e303370043230af4175a01f59723))
* Add AliasOption type ([73041a5](https://github.com/nadlejs/nadle/commit/73041a5927ec55873d42178594b0c4b8f67dc8b4))
* Add cross-workspace task dependency ([#315](https://github.com/nadlejs/nadle/issues/315)) ([2938327](https://github.com/nadlejs/nadle/commit/29383270be732b97d577bf771ebc4add6a3a4515))
* Add task name validation ([#288](https://github.com/nadlejs/nadle/issues/288)) ([f1ef008](https://github.com/nadlejs/nadle/commit/f1ef0083ed97edbf498e35ee77a7df26ef971f2b))
* Enhance task timing with performance.now() and improve time formatting ([#330](https://github.com/nadlejs/nadle/issues/330)) ([c70958f](https://github.com/nadlejs/nadle/commit/c70958fb2d0ac4886fde20c71aafc549797eafa9))
* Implement graceful cancellation of other tasks on failure ([#305](https://github.com/nadlejs/nadle/issues/305)) ([36ea609](https://github.com/nadlejs/nadle/commit/36ea609aef834c5e8c4a90a5c8937855c869d05f))
* Inject workspace tasks when running tasks from root workspace ([#319](https://github.com/nadlejs/nadle/issues/319)) ([57a3ee4](https://github.com/nadlejs/nadle/commit/57a3ee4a310d4ac832294336cb75c5eebac0cd98))
* Introduce defineTask factory ([#294](https://github.com/nadlejs/nadle/issues/294)) ([a25bd37](https://github.com/nadlejs/nadle/commit/a25bd3731570241d7d6987abfa3c6e36be67e785))
* Introduce fuzzy sort for task selection ([#299](https://github.com/nadlejs/nadle/issues/299)) ([27e61c8](https://github.com/nadlejs/nadle/commit/27e61c862dd7be987d23e69803141bbdc4e0543e))
* Introduce interactive mode ([#286](https://github.com/nadlejs/nadle/issues/286)) ([70898de](https://github.com/nadlejs/nadle/commit/70898de3c61aa42d8bf5fee361123bc6ee51101b))
* Restrict configure() usage to root config file only ([#327](https://github.com/nadlejs/nadle/issues/327)) ([1c38d44](https://github.com/nadlejs/nadle/commit/1c38d441e15c542a1edae8c8c61e47cd9eef255f))
* Support aliasing workspace names ([#321](https://github.com/nadlejs/nadle/issues/321)) ([80d5adc](https://github.com/nadlejs/nadle/commit/80d5adc368fc8cb9d7c596f20ce232fa70f7ea49))
* Support project-scoped task execution based on current working directory ([#336](https://github.com/nadlejs/nadle/issues/336)) ([113e423](https://github.com/nadlejs/nadle/commit/113e423cab24f5929305bf3476a3fcb874bb41c1))
* Update task options to use MaybeArray for improved flexibility ([#333](https://github.com/nadlejs/nadle/issues/333)) ([a5279dd](https://github.com/nadlejs/nadle/commit/a5279dddd5b9a14fd76d00ffbfc9dc9d85f06165))
* Update task suggestion/auto-correct logic for workspaces ([#339](https://github.com/nadlejs/nadle/issues/339)) ([b1858ca](https://github.com/nadlejs/nadle/commit/b1858cabe307e7ed37ff24dee4f4f54620d3eacf))
* Workspaced task detection ([#313](https://github.com/nadlejs/nadle/issues/313)) ([835648f](https://github.com/nadlejs/nadle/commit/835648f8d250be3adbd187aef63e78394c529ca4))
* Workspaces detection ([#310](https://github.com/nadlejs/nadle/issues/310)) ([ec84a8a](https://github.com/nadlejs/nadle/commit/ec84a8a058943a1078d83426fed2f7ccedccef8f))

### Bug Fixes

* Do not traverse up to find the closest config file ([#349](https://github.com/nadlejs/nadle/issues/349)) ([0b9f8e2](https://github.com/nadlejs/nadle/commit/0b9f8e2e880e0eaeae185c2d370ff9d7256199ef))
* Footer should not show when choosing task ([#302](https://github.com/nadlejs/nadle/issues/302)) ([5394e67](https://github.com/nadlejs/nadle/commit/5394e671f5d10ad2aec77b609f81e329bc536d25))
* Normalize Workspace's relativePath for Windows compatibility ([#322](https://github.com/nadlejs/nadle/issues/322)) ([442b042](https://github.com/nadlejs/nadle/commit/442b042034fb5b6c03e53337e541c15294869014))
* Resolved tasks should be printed after welcome line ([#353](https://github.com/nadlejs/nadle/issues/353)) ([c7202cd](https://github.com/nadlejs/nadle/commit/c7202cda592b55b9f5249241517f2f3fe14bb89e))


### Documentation

* Add API reference ([#304](https://github.com/nadlejs/nadle/issues/304)) ([21bf680](https://github.com/nadlejs/nadle/commit/21bf680c9cf5c6e55c161d30d71a25275cc28630))
* Add JSDoc comments for public APIs ([#332](https://github.com/nadlejs/nadle/issues/332)) ([7214137](https://github.com/nadlejs/nadle/commit/721413734a7f50e395033760b6a9deca369fd205))


### Internal

* Add buffering mechanism for delayed task registration ([#325](https://github.com/nadlejs/nadle/issues/325)) ([4d80ed5](https://github.com/nadlejs/nadle/commit/4d80ed55e723caa9e68e13f197b3d415cbf6a4da))
* Add more workspaces tests ([#350](https://github.com/nadlejs/nadle/issues/350)) ([e63b3a5](https://github.com/nadlejs/nadle/commit/e63b3a5bfc42b797d9ec1e321a97366a24b16704))
* Drop top-level configFile field ([#348](https://github.com/nadlejs/nadle/issues/348)) ([8173ba4](https://github.com/nadlejs/nadle/commit/8173ba425c6e6b56cd7d25db30d697855f452353))
* Enhance task state management with thread ID and default state ([#343](https://github.com/nadlejs/nadle/issues/343)) ([fcfc1d3](https://github.com/nadlejs/nadle/commit/fcfc1d3a2a132f52e994e4ccd094542a678a2d71))
* Extract option resolution logic from Nadle class ([#345](https://github.com/nadlejs/nadle/issues/345)) ([c2fa8a9](https://github.com/nadlejs/nadle/commit/c2fa8a949707532867c14dd9a66aebc5be30d85d))
* Fix Sonarqube issues ([#301](https://github.com/nadlejs/nadle/issues/301)) ([c6c9dc8](https://github.com/nadlejs/nadle/commit/c6c9dc84539d5baad774793f436960869b719999))
* Improve error handling and logging messages ([#344](https://github.com/nadlejs/nadle/issues/344)) ([616472b](https://github.com/nadlejs/nadle/commit/616472bcc8b6a01a0db178ee69363646397a30f9))
* Improve profiling summary rendering ([#292](https://github.com/nadlejs/nadle/issues/292)) ([9735fb9](https://github.com/nadlejs/nadle/commit/9735fb9d9b29cb22d9ba75dce52738730d49c07c))
* Increase test timeout for Windows ([04cb76c](https://github.com/nadlejs/nadle/commit/04cb76cfeb7aaf3cde6abd3d084b294e6674bff7))
* Increase timeout for --clean-cache tests ([ec3a4d0](https://github.com/nadlejs/nadle/commit/ec3a4d07588156fe052bad9a5d5e0dd77345a213))
* Introduce event emitter/listener system for internal event handling ([#341](https://github.com/nadlejs/nadle/issues/341)) ([d7ae0bd](https://github.com/nadlejs/nadle/commit/d7ae0bdcac4c45261a50d2b452c0ec8a4c4b8a26))
* Introduce executionTracker for future public APIs ([#342](https://github.com/nadlejs/nadle/issues/342)) ([2ba6402](https://github.com/nadlejs/nadle/commit/2ba64029a090c97af45cdf77446a64dd28c27a48))
* Monorepo setup ([0b9f8e2](https://github.com/nadlejs/nadle/commit/0b9f8e2e880e0eaeae185c2d370ff9d7256199ef))
* Re-organize internal structure ([#338](https://github.com/nadlejs/nadle/issues/338)) ([01c7ce9](https://github.com/nadlejs/nadle/commit/01c7ce9fb2feb006ef3ea7db633689c4c6fd47ce))
* Rename configurations to options ([#296](https://github.com/nadlejs/nadle/issues/296)) ([35533f0](https://github.com/nadlejs/nadle/commit/35533f0358a462abdff616bda975c6e5630536f0))
* Rename registry references to taskRegistry for clarity ([#328](https://github.com/nadlejs/nadle/issues/328)) ([72e5a5c](https://github.com/nadlejs/nadle/commit/72e5a5c7bf2611237319e3947478ee66ed19fe66))
* Stabilize error pointing snapshot ([8173ba4](https://github.com/nadlejs/nadle/commit/8173ba425c6e6b56cd7d25db30d697855f452353))
* Streamline task status updates with a new updateTask method ([#329](https://github.com/nadlejs/nadle/issues/329)) ([50f4045](https://github.com/nadlejs/nadle/commit/50f4045c0766b7b2c7d0da6061793bcda8e5aec5))
* Unify task execution logic using handler pattern ([#340](https://github.com/nadlejs/nadle/issues/340)) ([51559d0](https://github.com/nadlejs/nadle/commit/51559d0951e109aeeebc349853ef90403e7dba00))


### Miscellaneous

* Add DeepWiki badge to README ([259c584](https://github.com/nadlejs/nadle/commit/259c5841151682085dee8a3d7f0f0be8099de5c2))
* **deps-dev:** Bump the minor-updates for eslint, typescript-eslint, cspell, @types/node ([#347](https://github.com/nadlejs/nadle/issues/347)) ([f2a03eb](https://github.com/nadlejs/nadle/commit/f2a03ebf7f6ad22792e4d6ad17e750c4e38494ac))
* **deps-dev:** Bump the minor-updates group with 5 updates ([#303](https://github.com/nadlejs/nadle/issues/303)) ([64c36e8](https://github.com/nadlejs/nadle/commit/64c36e8a2eec6dc9439439b66e341e0343a089fc))
* **deps-dev:** Bump the minor-updates group with 6 updates ([#297](https://github.com/nadlejs/nadle/issues/297)) ([bcaebe8](https://github.com/nadlejs/nadle/commit/bcaebe8ac601c887f343f3290ecd58a482512f94))
* Enable thread pool for vitest ([#354](https://github.com/nadlejs/nadle/issues/354)) ([9ffab6c](https://github.com/nadlejs/nadle/commit/9ffab6c69a72d0567cf8c195044dbe98fa0df221))
* Enforce node builtin module import restrictions ([#324](https://github.com/nadlejs/nadle/issues/324)) ([1017714](https://github.com/nadlejs/nadle/commit/1017714ef6be45651c7ead579b168daf3c358501))
* Throw error when API documentation contains warnings ([73041a5](https://github.com/nadlejs/nadle/commit/73041a5927ec55873d42178594b0c4b8f67dc8b4))
* Update package description and keywords for clarity ([a9640ee](https://github.com/nadlejs/nadle/commit/a9640ee52cc5b83970a160c0e9232dfe9d6fefbe))
* Update README ([ed72c43](https://github.com/nadlejs/nadle/commit/ed72c4383d8a5524b77c8602efc00bc2024febe6))
* Use task identifier everywhere ([#317](https://github.com/nadlejs/nadle/issues/317)) ([68c002d](https://github.com/nadlejs/nadle/commit/68c002dfe875ad799ecb583d79e0dfbe7c78e93c))

## [0.4.0](https://github.com/nadlejs/nadle/compare/v0.3.7...v0.4.0) (2025-06-27)


### ⚠ BREAKING CHANGES

* rename showSummary option to footer for clarity ([#278](https://github.com/nadlejs/nadle/issues/278))
* simplify public APIs ([#259](https://github.com/nadlejs/nadle/issues/259))

### Features

* Add license field and update package.json exports structure ([#258](https://github.com/nadlejs/nadle/issues/258)) ([b11f429](https://github.com/nadlejs/nadle/commit/b11f429d69555a5214295579c79d310ce923d6d8))
* Add support for cleaning cache directory with --clean-cache option ([#275](https://github.com/nadlejs/nadle/issues/275)) ([1fa301a](https://github.com/nadlejs/nadle/commit/1fa301a09517c317eeac34490b87e1cd0f6da154))
* Allow specifying custom cache directory ([#263](https://github.com/nadlejs/nadle/issues/263)) ([bcf8b8e](https://github.com/nadlejs/nadle/commit/bcf8b8ee9ed756b364536e5454a571e6ede08756))
* Implement Copy Task ([#269](https://github.com/nadlejs/nadle/issues/269)) ([784bb70](https://github.com/nadlejs/nadle/commit/784bb7090334c3bd942c6582b9dbc5fd55f1fdef))
* Include config file into cache input ([#281](https://github.com/nadlejs/nadle/issues/281)) ([3138316](https://github.com/nadlejs/nadle/commit/31383169280bde60199c8b8cd27777b0c6b8d05b))


### Internal

* Avoid using process.cwd() everywhere ([#256](https://github.com/nadlejs/nadle/issues/256)) ([360e85f](https://github.com/nadlejs/nadle/commit/360e85fe9d0966b77d0c28d833b5db10c860482b))
* Fix misc typo ([#270](https://github.com/nadlejs/nadle/issues/270)) ([27ad24f](https://github.com/nadlejs/nadle/commit/27ad24fe6162a20f49881e9120ad6aaf3d04d127))
* Refactor and improve snapshots ([#280](https://github.com/nadlejs/nadle/issues/280)) ([743684b](https://github.com/nadlejs/nadle/commit/743684b607b2968ed87dd6c7961897f24366c6d8))
* Rename showSummary option to footer for clarity ([#278](https://github.com/nadlejs/nadle/issues/278)) ([3861503](https://github.com/nadlejs/nadle/commit/3861503c2d864b1e491b172c705509f61f968712))
* Reorganize structure ([#283](https://github.com/nadlejs/nadle/issues/283)) ([8e86eec](https://github.com/nadlejs/nadle/commit/8e86eecaf167fc27cce561b7e21b5158fefbf05d))
* Simplify options resolution and enhance component initializations ([#279](https://github.com/nadlejs/nadle/issues/279)) ([806622c](https://github.com/nadlejs/nadle/commit/806622c3301b5397b5f25e89b27f708c6538bfce))
* Simplify public APIs ([#259](https://github.com/nadlejs/nadle/issues/259)) ([48672c9](https://github.com/nadlejs/nadle/commit/48672c9e8a595bfdd4bbc3f61cb21b2c9b259e2f))


### Miscellaneous

* Align package names ([#276](https://github.com/nadlejs/nadle/issues/276)) ([02c63e2](https://github.com/nadlejs/nadle/commit/02c63e28dcb5ec316710943a56a5c167fc101714))
* **deps-dev:** Bump the minor-updates group with 5 updates ([#260](https://github.com/nadlejs/nadle/issues/260)) ([44ee0d6](https://github.com/nadlejs/nadle/commit/44ee0d61cf740f190bc8a7dd341d19c6bf660e3c))
* Reorder fields in package.json exports to ensure proper resolution by TypeScript ([#268](https://github.com/nadlejs/nadle/issues/268)) ([e668b60](https://github.com/nadlejs/nadle/commit/e668b60ab63906c00242f91d9cfbff7384b6cad1))
* Update repository links to use the new organization ([#273](https://github.com/nadlejs/nadle/issues/273)) ([5c2ad6c](https://github.com/nadlejs/nadle/commit/5c2ad6cc1cd94467b43b8c5d51f4bc56d211c211))

## [0.3.7](https://github.com/nadlejs/nadle/compare/v0.3.6...v0.3.7) (2025-06-22)


### Features

* Add --exclude option to prevent specified tasks from executing ([#250](https://github.com/nadlejs/nadle/issues/250)) ([88edd7e](https://github.com/nadlejs/nadle/commit/88edd7ee5201d60d57065178ced846a00560a65c))
* Update input handling to use fast-glob's dynamic pattern check ([#253](https://github.com/nadlejs/nadle/issues/253)) ([9b6c86a](https://github.com/nadlejs/nadle/commit/9b6c86a235c00ba9d768fb1b595b47305f542791))


### Bug Fixes

* Resolve working directory relative to project directory instead of cwd ([#252](https://github.com/nadlejs/nadle/issues/252)) ([09aec98](https://github.com/nadlejs/nadle/commit/09aec9807f2664a6d44d8eab20e0f563144aedc5))


### Internal

* Simplify resolveCLIOptions function and extract transformers ([#255](https://github.com/nadlejs/nadle/issues/255)) ([7db6f2b](https://github.com/nadlejs/nadle/commit/7db6f2b8bf3a33a6822a2ce8c1e278492463355d))

## [0.3.6](https://github.com/nadlejs/nadle/compare/v0.3.5...v0.3.6) (2025-06-22)


### Features

* Add projectDir resolution ([#204](https://github.com/nadlejs/nadle/issues/204)) ([c559100](https://github.com/nadlejs/nadle/commit/c5591007d269cd3b48c24f92a7986a8847430d64))
* **caching:** Add --no-cache option to disable task caching ([#240](https://github.com/nadlejs/nadle/issues/240)) ([f4a681f](https://github.com/nadlejs/nadle/commit/f4a681fb9aba496d7c3e26e1c252115b4b167a99))
* **caching:** Add input and output declarations for tasks ([#184](https://github.com/nadlejs/nadle/issues/184)) ([4cfcaee](https://github.com/nadlejs/nadle/commit/4cfcaee8d516ff47b80c44b23d173cc2b6fbcfd8))
* **caching:** Allow task to be up-to-date ([#198](https://github.com/nadlejs/nadle/issues/198)) ([f01d92f](https://github.com/nadlejs/nadle/commit/f01d92f720dc4163af7631ad2aeafaa0b0d2aaee))
* **caching:** Cache key/metadata generation and detection ([#194](https://github.com/nadlejs/nadle/issues/194)) ([f93d7f7](https://github.com/nadlejs/nadle/commit/f93d7f76e30d6816ecbfb3ae99439d03ce13f817))
* **caching:** Implement CacheManager ([#182](https://github.com/nadlejs/nadle/issues/182)) ([38956cd](https://github.com/nadlejs/nadle/commit/38956cdb98adf6b0007d1752a37043ec74d5206a))
* **caching:** Implement output caching and restoration ([#203](https://github.com/nadlejs/nadle/issues/203)) ([f7c34cc](https://github.com/nadlejs/nadle/commit/f7c34ccce8026c34090da0dff7bee5f26e4be10f))
* **caching:** Introduce Inputs/Outputs declarations ([#234](https://github.com/nadlejs/nadle/issues/234)) ([fc315a8](https://github.com/nadlejs/nadle/commit/fc315a88e4b413215be305bd2f6e639134fb7a6f))
* **caching:** Update output caching to use projectDir for saving and restoring outputs ([#215](https://github.com/nadlejs/nadle/issues/215)) ([7ae1aec](https://github.com/nadlejs/nadle/commit/7ae1aecd7b989e5077470436219096a84adfac3f))
* **caching:** Use object-hash instead of self implementing ([3d69c1f](https://github.com/nadlejs/nadle/commit/3d69c1f39e66aaca193480068bc0f08c6733fb9c))
* **reporter:** Add support for task status 'up-to-date' and 'from-cache' ([#217](https://github.com/nadlejs/nadle/issues/217)) ([26ad307](https://github.com/nadlejs/nadle/commit/26ad3079c46c38cac4c4ebfe7a041259d4e20a47))


### Bug Fixes

* Suppress initial logs until loading configuration file ([#238](https://github.com/nadlejs/nadle/issues/238)) ([a9cb70c](https://github.com/nadlejs/nadle/commit/a9cb70c77e864214819d2d64f01e9b9fcda04fa4))


### Internal

* Add project directory test for various package managers ([#226](https://github.com/nadlejs/nadle/issues/226)) ([b350bf1](https://github.com/nadlejs/nadle/commit/b350bf1f98023d418a82d5199a85550f6d645f9c))
* Implement custom Vitest matchers for task order and status assertions ([#243](https://github.com/nadlejs/nadle/issues/243)) ([962ec71](https://github.com/nadlejs/nadle/commit/962ec71ad118880c0f2e39cccb66d7c66bd7eaa0))
* Increase timeout for order execution tests ([391f0d3](https://github.com/nadlejs/nadle/commit/391f0d37d0a9aac5f89e28f0c1a19660846b6e66))
* Increase timeout for order tests in basic.test.ts ([7b1178c](https://github.com/nadlejs/nadle/commit/7b1178c886f96174a00cce5d7992911af5ac5596))
* **reporter:** Improve running tasks section ([#222](https://github.com/nadlejs/nadle/issues/222)) ([a206769](https://github.com/nadlejs/nadle/commit/a206769bf4d632d3b7f077786a07b5416cdb3481))
* Update version handling and display version in navbar ([#235](https://github.com/nadlejs/nadle/issues/235)) ([4a416ec](https://github.com/nadlejs/nadle/commit/4a416ec95579cba1a5ccf35733eae29761b16f96))


### Miscellaneous

* **deps-dev:** Bump @types/node from 20.17.57 to 20.19.0 ([#209](https://github.com/nadlejs/nadle/issues/209)) ([2e7b949](https://github.com/nadlejs/nadle/commit/2e7b9495c9936465f05780e1d39c7bef29655eaf))
* **deps-dev:** Bump knip from 5.60.2 to 5.61.0 ([#192](https://github.com/nadlejs/nadle/issues/192)) ([1ba2dd9](https://github.com/nadlejs/nadle/commit/1ba2dd9a129d43de4d911d9f1449418570a8413f))
* **deps-dev:** Bump vitest from 3.2.2 to 3.2.3 ([#173](https://github.com/nadlejs/nadle/issues/173)) ([277be91](https://github.com/nadlejs/nadle/commit/277be918c551624fc944aa085f52b22570f9e07d))
* **deps:** Bump glob from 11.0.2 to 11.0.3 ([#189](https://github.com/nadlejs/nadle/issues/189)) ([e7ce5e2](https://github.com/nadlejs/nadle/commit/e7ce5e2a99e8ee239e4fbcc9501c8f5a31138bb9))
* **deps:** Bump tinypool from 1.1.0 to 1.1.1 ([#218](https://github.com/nadlejs/nadle/issues/218)) ([414f325](https://github.com/nadlejs/nadle/commit/414f3256259e382965836d72ebfe933392c1d50f))
* Remove other changelog libraries ([962ec71](https://github.com/nadlejs/nadle/commit/962ec71ad118880c0f2e39cccb66d7c66bd7eaa0))
* Remove sourcemap and code splitting options ([#195](https://github.com/nadlejs/nadle/issues/195)) ([9e67378](https://github.com/nadlejs/nadle/commit/9e6737889e7e21edd882373ac899209d69745b10))
* Update release-please configuration and version annotation ([467f3e4](https://github.com/nadlejs/nadle/commit/467f3e492add2bc77821c359278a0a9546f33b40))
* Update release-please version annotation comment ([fb9bebf](https://github.com/nadlejs/nadle/commit/fb9bebf48f937039282a5c3773a000b971ee43a9))
* Use uncompress size ([#201](https://github.com/nadlejs/nadle/issues/201)) ([246334d](https://github.com/nadlejs/nadle/commit/246334d9def34a70dcbbc3ee6647997f8abfe8c5))

## 0.3.5

### Patch Changes

- 52d11e6: correct workers configurations resolve
- 6e62514: upgrade nadle from 0.3.3 to 0.3.4
- 23036af: remove bin folder
- 65f2924: fix permission error when installing and running test using tsc
- 687a8de: allow configuration file resolution from nested directories
- fbf298b: reduce default render interval and improve duration formatting
- 033d31c: execute task sequentially as default
- df2caeb: bundle index.d.ts only

## 0.3.4

### Patch Changes

- e0c176d: print number of workers will be used
- 795f945: add algolia search
- fc590a4: add DeleteTask
- b799d36: print nadle location
- 97e5a1b: support Node.js 20

## 0.3.3

### Patch Changes

- 7941473: Print resolved tasks when user specifies abbreviations
- 8e1e27a: propagate workingDir config to PnpmTask and ExecTask
- 194cfde: add --stacktrace option
- 7ea8e26: add new lines after task starts and before task done
- f79ef08: pass resolved workingDir as param to task callback
- b4488fc: support passing environment variables to tasks
- f018665: improve in-progress info

## 0.3.2

### Patch Changes

- 13848bf: optimize bundled size
- 2556b60: allow to run specified tasks in order
- 5196558: allow to specify task with abbreviation
- 34e9360: add suggestions when the specified task not exist

## 0.3.1

### Minor Changes

- ee25bfc: add --show-config option
- 6a32bec: allow to specify configuration from config file

## 0.3.0

### Minor Changes

- de5e348: Move CLI to separate package

### Patch Changes

- 6434585: add cycle detection logic

## 0.2.5

### Patch Changes

- 72df2b8: Add welcome message
