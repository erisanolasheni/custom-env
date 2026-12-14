'use strict'

const fs = require('fs')
const path = require('path')
const dotenv = require('dotenv')
const expand = require('dotenv-expand')

function findFile(dir, name, fallback, quiet) {
    if (!fs.statSync(dir).isDirectory()) {
        throw new Error('dir must be a directory')
    }

    // Match literal filenames only. Environment names can contain regex characters.
    const files = new Set(fs.readdirSync(dir, { withFileTypes: true })
        .filter(entry => entry.isFile() || entry.isSymbolicLink())
        .map(entry => entry.name))

    if (name) {
        const names = [name]
        if (name === 'dev') names.push('development')
        if (name === 'development') names.push('dev')
        for (const candidate of names) {
            const file = '.env.' + candidate
            if (files.has(file)) return path.join(dir, file)
        }
        if (!quiet) {
            const message = fallback && files.has('.env') ? ' Falling back to .env config' : ''
            console.warn('No env file present for the current environment: ' + name + message)
        }
        if (!fallback) return false
    }

    if (files.has('.env')) return path.join(dir, '.env')
    if (!name && !quiet) console.warn('No .env file present in ' + dir)
    return false
}

function env(input = true, directory, fallback = true, legacyFallback) {
    const options = input && typeof input === 'object'
        ? input
        : { env: input, dir: directory, defaultEnvFallback: legacyFallback === undefined ? fallback : legacyFallback }
    const { env: requested = true, dir, defaultEnvFallback = true, quiet = false, dotenvOptions = {} } = options
    const name = requested === true ? process.env.NODE_ENV : requested
    const file = findFile(
        path.resolve(dir == null ? process.cwd() : dir),
        typeof name === 'string' ? name.trim() : '',
        defaultEnvFallback !== false,
        quiet
    )

    // dotenv-expand v5 always writes to process.env. Only forward compatible options.
    const configDotEnv = {
        path: file,
        encoding: dotenvOptions.encoding,
        override: dotenvOptions.override,
        debug: !quiet && dotenvOptions.debug,
        quiet: quiet || dotenvOptions.quiet !== false
    }
    if (file) {
        const result = dotenv.config(configDotEnv)
        if (result.error) throw result.error
        if (options.expand !== false) expand(result)
    }

    // Keep the legacy chain and getters available for callers inspecting a load.
    // A named ESM import has no receiver, so don't depend on "this".
    const customEnvConfig = { dir, envname: requested, defaultEnvFallback }
    module.exports.main = {
        env: requested,
        dir,
        encoding: configDotEnv.encoding,
        customEnvConfig,
        configDotEnv,
        getCustomEnvConfig: () => customEnvConfig,
        getDotEnvConfig: () => configDotEnv,
        setCustomEnvConfig: values => Object.assign(customEnvConfig, values),
        setDotEnvConfig: values => Object.assign(configDotEnv, values)
    }
    return module.exports
}

function dotenvConfig(values) {
    module.exports.main.setDotEnvConfig(values)
    return module.exports
}

function config(values) {
    module.exports.main.setCustomEnvConfig(values)
    return module.exports
}

module.exports = { env, dotenvConfig, config }
