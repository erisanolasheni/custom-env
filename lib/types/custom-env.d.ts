export interface DotenvOptions {
    encoding?: string
    override?: boolean
    debug?: boolean
    quiet?: boolean
}

export interface Options {
    /** true selects NODE_ENV. false selects .env directly. */
    env?: string | boolean
    dir?: string | null
    defaultEnvFallback?: boolean
    /** Suppress custom-env warnings and dotenv output. */
    quiet?: boolean
    /** Set to false to preserve literal dollar signs. */
    expand?: boolean
    dotenvOptions?: DotenvOptions
}

export function env(options: Options): typeof import('./custom-env')
export function env(
    environment?: string | boolean,
    directory?: string | null,
    defaultEnvFallback?: boolean,
    legacyFallback?: boolean
): typeof import('./custom-env')

/** @deprecated Use env({ dotenvOptions }) to configure the initial load. */
export function dotenvConfig(options: DotenvOptions): typeof import('./custom-env')
/** @deprecated Pass options directly to env(). */
export function config(options: Options & { envname?: string }): typeof import('./custom-env')
