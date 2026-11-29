# 08 — Configuration Loading

Nadle configuration is loaded from config files, merged with CLI options, and resolved
to a final set of options.

## Supported Formats

Config files may use any of these extensions:

| Extension | Module Format                             |
| --------- | ----------------------------------------- |
| `.js`     | ESM syntax, in a package of either `type` |
| `.mjs`    | ESM                                       |
| `.ts`     | TypeScript (transpiled at runtime)        |
| `.mts`    | TypeScript ESM (transpiled at runtime)    |

A config file loads the library through ESM `import`. Loading it through CommonJS `require`
(`.cjs`/`.cts` files, or `require("nadle")` in any config file) is not supported and fails
with a load error whose message names ESM and `nadle.config.ts` or `nadle.config.mjs` as the fix.

## Default Config File

The default config file name is `nadle.config.ts`. Nadle searches for config files in
this precedence order:

1. `nadle.config.js`
2. `nadle.config.ts`
3. `nadle.config.mjs`
4. `nadle.config.mts`

If multiple exist, the first match wins (JS before TS, TS before MTS).

The `--config` flag overrides this search and specifies an explicit path. The file may live
outside the project root; its imports are resolved relative to the file's own location, so a
config outside the project cannot import packages that are only installed in the project.

A config file that cannot be loaded (syntax error, unresolvable import, or an error thrown
while it runs) is a configuration error: the message names the file and the underlying cause.

## Runtime Transpilation

Config files are loaded using `jiti`, which provides:

- ESM support regardless of the project's module format.
- TypeScript transpilation without a separate build step.
- Interop for default exports.

## Loading Flow

Config files are loaded within an `AsyncLocalStorage` context bound to the active Nadle
instance. This enables `tasks.register()` and `configure()` to route registrations to the
correct instance without requiring explicit parameters.

1. **CLI parse**: yargs parses command-line arguments.
2. **Config file resolution**: find and load the root config file.
3. **Root config execution**: the config file runs within the instance context, calling
   `tasks.register()` and optionally `configure()`.
4. **Workspace config loading**: for each workspace with a config file, set the
   workspace context and load the file (still within the same instance context).
5. **Project resolution**: resolve project structure, workspaces, and dependencies.
6. **Task finalization**: flush the task registry buffer into the final registry.
7. **Options merge**: combine defaults, file options, and CLI options.

## The `configure()` Function

The `configure()` function may be called from the **root config file only**. It sets
file-level options that are merged between defaults and CLI options.

Accepted options:

| Option                 | Type               | Description                                                             |
| ---------------------- | ------------------ | ----------------------------------------------------------------------- |
| `alias`                | object or function | Workspace alias configuration (see [07-workspace.md](07-workspace.md)). |
| `cache`                | boolean            | Enable or disable caching.                                              |
| `cacheDir`             | string             | Custom cache directory path.                                            |
| `footer`               | boolean            | Enable or disable the live footer.                                      |
| `implicitDependencies` | boolean            | Enable implicit workspace task dependencies and root aggregation.       |
| `logLevel`             | string             | Log level (`"error"`, `"log"`, `"info"`, `"debug"`).                    |
| `maxCacheEntries`      | number             | Maximum cache entries to keep per task (positive integer).              |
| `reporter`             | string             | Output reporter (`"default"`, `"agent"`).                               |
| `parallel`             | boolean            | Enable parallel execution mode.                                         |
| `minWorkers`           | number or string   | Minimum worker thread count.                                            |
| `maxWorkers`           | number or string   | Maximum worker thread count.                                            |

If `configure()` is called from a non-root workspace config file, it raises an error.

### Validation

`configure()` validates its options at config-load time and raises a configuration error
(exit code 2) for any malformed value, rather than failing later or silently ignoring it:

- `cache`, `footer`, `parallel`, `implicitDependencies` must be booleans.
- `cacheDir` must be a non-empty string.
- `maxCacheEntries` must be a positive integer.
- `logLevel` must be one of the supported levels; `reporter` one of the supported reporters.
- `minWorkers` / `maxWorkers` must be a positive integer or a percentage string (e.g. `"50%"`).
- `alias` must be an object or a function.

## Option Precedence

Options are merged in this order (later wins):

```
Built-in defaults < File options (configure()) < CLI flags
```

## Built-in Defaults

| Option                 | Default                                 |
| ---------------------- | --------------------------------------- |
| `cache`                | `true`                                  |
| `footer`               | `true` (but `false` in CI environments) |
| `implicitDependencies` | `true`                                  |
| `parallel`             | `false`                                 |
| `logLevel`             | `"log"`                                 |
| `summary`              | `false`                                 |
| `cleanCache`           | `false`                                 |
| `minWorkers`           | `availableParallelism - 1`              |
| `maxWorkers`           | `availableParallelism - 1`              |

## Worker Count Resolution

Worker count values can be:

- An integer: used directly.
- A percentage string (e.g., `"50%"`): multiplied by `availableParallelism` and rounded.

The result is always clamped to `[1, availableParallelism]`. The `minWorkers` value is
additionally capped at `maxWorkers`.

## Supported Log Levels

The following log levels are supported, in increasing verbosity:

1. `"error"` — errors only
2. `"log"` — standard output (default)
3. `"info"` — informational messages
4. `"debug"` — debug-level output
