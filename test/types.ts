import { env, Options } from '..'
import customEnv = require('..')

const options: Options = { env: true, quiet: true, dotenvOptions: { override: true } }
env()
env(true)
env(false)
env('qa', './config', false)
env(undefined, null, true, false)
customEnv.env(options).env({ expand: false }).dotenvConfig({ quiet: true })
// @ts-expect-error environment names must be strings or booleans
env(12)
// @ts-expect-error quiet is a boolean
env({ quiet: 'true' })
