# custom-env

Load environment-specific configuration from a file such as `.env.staging` into Node.js `process.env`.

## Installation

```sh
npm install custom-env
```

## Quick start

Create `.env.staging` in the directory where you run Node.

```dotenv
APP_ENV=staging
HOSTNAME_EXAMPLE=staging.example.com
APP_URL=https://${HOSTNAME_EXAMPLE}
```

Call `env` before reading your configuration. With CommonJS, use

```js
require('custom-env').env('staging')
console.log(process.env.APP_URL) // https://staging.example.com
```

With ES modules or TypeScript, use

```js
import { env } from 'custom-env'

env('staging')
console.log(process.env.APP_ENV) // staging
```

If another ES module reads configuration during initialization, load it with
`await import('./app.js')` after calling `env()`. Static imports run first.

## Selecting a file

| Call | File selection |
| --- | --- |
| `env()` or `env(true)` | Read `NODE_ENV` at call time. Use `.env` when unset. |
| `env(false)` | Load `.env` directly. |
| `env('prod')` | Load `.env.prod` regardless of `NODE_ENV`. |
| `env('prod', './config')` | Look in `config` relative to `process.cwd()`. |
| `env('prod', '/var/www/pm/')` | Look for `/var/www/pm/.env.prod`. |
| `env('prod', null, false)` | Skip the fallback to `.env` if `.env.prod` is missing. |

Names match literally. `dev` and `development` also try each other's file if the exact
name is missing. A missing named file normally triggers a warning and a search
for `.env` in the same directory. A missing directory throws an error.

If a script runs from another working directory, use an absolute path.
For example, in a CommonJS script at `bin/worker.js`, you can use
`env('prod', require('node:path').resolve(__dirname, '..'))` to read from the project root.
An explicit name selects a file without changing `NODE_ENV`.

## Options

```js
const { env } = require('custom-env')

env({
  env: 'production',
  dir: './config',
  defaultEnvFallback: false,
  quiet: true,
  expand: true,
  dotenvOptions: { override: true }
})
```

| Option | Default | Behavior |
| --- | --- | --- |
| `env` | `true` | Environment name or boolean, as above. |
| `dir` | `process.cwd()` | Directory containing the files. |
| `defaultEnvFallback` | `true` | Allow a missing named file to fall back to `.env`. |
| `quiet` | `false` | Set to `true` to silence missing-file warnings and request quiet loading from dotenv. |
| `expand` | `true` | Expand variable references in values. |
| `dotenvOptions` | `{}` | Supports `encoding`, `override`, `debug` and `quiet`. |

The dotenv startup banner is off by default. Use `dotenvOptions: { quiet: false }`
to enable it. Top-level `quiet: true` takes precedence over nested logging options.
Dotenv's own environment variables can override its logging settings.

Existing environment values take precedence unless you set `override: true`.
The file loads synchronously. Pass options directly to `env()` because chaining
`.config()` or `.dotenvConfig()` after loading cannot change the initial read.

## Variable expansion and literal dollar signs

Expansion runs automatically using [dotenv-expand](https://github.com/motdotla/dotenv-expand).
The quick start shows a reference to another variable. To keep a literal dollar sign,
escape it once in the file.

```dotenv
EXAMPLE=abc\$123
```

This produces `abc$123`. For files containing literal values throughout, use
`env({ expand: false })` and leave the dollar signs unescaped.
Keep real environment files and credentials out of source control.

## TypeScript usage

The package includes declarations for the loader and its options.

```ts
import { env, type Options } from 'custom-env'

const options: Options = { env: true, quiet: true }
env(options)
```

## Contributing

Use Node.js 22 or 24 and run `npm ci` followed by `npm test`. Tests use temporary
directories and isolated Node processes. Please include a regression test for a bug fix.
For file selection reports, include your Node and custom-env versions, working directory,
file names, exact call and expected result. Replace secrets with example values.

## Sponsor and Support
Sponsoring and Supporting `custom-env` keeps the work going and improvements steady. [Buy me a coffe: https://www.buymeacoffee.com/olasheni](https://www.buymeacoffee.com/olasheni) Thanks in advance!



## Change Log

### 2.1.0 - 2026-12-14

- Add an options object for quiet loading, dotenv settings and optional expansion.
- Expose TypeScript declarations for dynamic and explicit environment selection.
- Match exact filenames and honor the fallback flag before reading files.
- Suppress the dotenv startup banner by default and limit dotenv to major version 17.

### 2.0.6 - 2024-07-18

#### Changed

- Minor edits on FUNDING.yml

### 2.0.5 - 2024-07-18

#### Changed

- Reverts dotenv-expand version

### 2.0.4 - 2024-07-18

#### Changed

- Create README.md file

### 2.0.3 - 2024-07-18

#### Changed

- Create FUNDING.yml file
- Updates `dotenv-expand`

### 2.0.2 - 2023-04-24

#### Changed

- Custom env now supports TypeScript, see [this](#TypeScript-Usage) for more info.
- You can now load configuration from the current environment by default without passing any argument to `env()` method

### 2.0 - 2020-02-21

#### Fixed

- Bug [#11](https://github.com/erisanolasheni/custom-env/issues/11) Inconsistency in envname loading fixed.
- Bug [#9](https://github.com/erisanolasheni/custom-env/issues/9) Default env config fall back fixed.

#### Changed

- You can now load configuration from the current environment by default without passing any argument to `env()` method

## Github Repo

[https://github.com/erisanolasheni/custom-env](https://github.com/erisanolasheni/custom-env)
