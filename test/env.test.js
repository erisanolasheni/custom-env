const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

// Each case starts with a fresh process.env and a private working directory.
function run(t, files, call, variables = {}, esm = false) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-env-'))
    t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
    for (const [file, contents] of Object.entries(files)) {
        const target = path.join(cwd, file)
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.writeFileSync(target, contents)
    }
    const url = require('node:url').pathToFileURL(require.resolve('..')).href
    const setup = esm
        ? 'import { env } from ' + JSON.stringify(url)
        : 'const { env } = require(' + JSON.stringify(require.resolve('..')) + ')'
    const source = [
        setup, call,
        'console.log(JSON.stringify([process.env.CE_VALUE, process.env.CE_OTHER]))'
    ].join(';')
    const result = spawnSync(process.execPath, ['--input-type=' + (esm ? 'module' : 'commonjs'), '-e', source], {
        cwd, encoding: 'utf8', env: { ...variables, SystemRoot: process.env.SystemRoot }
    })
    assert.equal(result.status, 0, result.stderr)
    const output = result.stdout.trimEnd().split(/\r?\n/)
    return { values: JSON.parse(output.pop()), logs: output.join('\n'), warnings: result.stderr }
}

const files = { '.env': 'CE_VALUE=base', '.env.prod': 'CE_VALUE=prod' }
const prod = { NODE_ENV: 'prod' }

test('env() and env(true) select NODE_ENV with no dotenv banner', t => {
    for (const call of ['env()', 'env(true)', 'env({ env: true })']) {
        assert.deepEqual(run(t, files, call, prod), { values: ['prod', null], logs: '', warnings: '' })
    }
})

test('no NODE_ENV selects the base file without warning', t => {
    assert.deepEqual(run(t, files, 'env()'), { values: ['base', null], logs: '', warnings: '' })
})

test('explicit name and absolute or relative directory override NODE_ENV', t => {
    const nested = { ...files, 'config/.env.prod': 'CE_VALUE=nested' }
    for (const dir of ["'./config'", "process.cwd() + '/config/'"]) {
        assert.equal(run(t, nested, "env('prod', " + dir + ")", { NODE_ENV: 'staging' }).values[0], 'nested')
    }
})

test('dev and development are aliases with exact matches preferred', t => {
    const dev = { '.env.dev': 'CE_VALUE=short', '.env.development': 'CE_VALUE=long' }
    assert.equal(run(t, dev, "env(' development ')").values[0], 'long')
    assert.equal(run(t, { '.env.dev': dev['.env.dev'] }, "env('development')").values[0], 'short')
    assert.equal(run(t, { '.env.development': dev['.env.development'] }, "env('dev')").values[0], 'long')
})

test('only literal filenames match', t => {
    const other = { 'backup.env.prod': 'CE_VALUE=backup', '.env.qa1': 'CE_VALUE=wrong' }
    for (const name of ['prod', 'qa.', '[']) {
        assert.equal(run(t, other, "env('" + name + "')").values[0], null)
    }
})

test('fallback stays in the selected directory and warns by default', t => {
    const result = run(t, { ...files, 'config/.env': 'CE_VALUE=nested' }, "env('qa', './config')")
    assert.equal(result.values[0], 'nested')
    assert.match(result.warnings, /Falling back/)
})

test('both positional and named options disable fallback before loading', t => {
    for (const call of ["env('qa', null, false)", "env('qa', null, true, false)",
        "env({env:'qa', defaultEnvFallback:false})"]) {
        const result = run(t, files, call)
        assert.equal(result.values[0], null)
        assert.doesNotMatch(result.warnings, /Falling back/)
    }
})

test('quiet suppresses missing file warnings, fallback and dotenv logs', t => {
    const call = "env({env:'qa', quiet:true, dotenvOptions:{quiet:false, debug:true}})"
    assert.deepEqual(run(t, files, call), { values: ['base', null], logs: '', warnings: '' })
    assert.equal(run(t, {}, call).warnings, '')
})

test('dotenv options apply to the initial load', t => {
    const variables = { CE_VALUE: 'existing' }
    assert.equal(run(t, files, 'env()', variables).values[0], 'existing')
    const result = run(t, files, 'env({dotenvOptions:{override:true, quiet:false}})', variables)
    assert.equal(result.values[0], 'base')
    assert.ok(result.logs)
})

test('ESM named import expands references and escaped dollars automatically', t => {
    const data = { '.env.prod': 'CE_VALUE=abc\\$123\nCE_OTHER=${CE_VALUE}/test' }
    assert.deepEqual(run(t, data, "env('prod')", {}, true).values, ['abc$123', 'abc$123/test'])
})

test('expansion can be disabled for literal dollar signs', t => {
    const data = { '.env': 'CE_VALUE=abc$123\nCE_OTHER=$CE_VALUE' }
    assert.deepEqual(run(t, data, 'env({expand:false})').values, ['abc$123', '$CE_VALUE'])
})

test('legacy chain remains callable', t => {
    const call = "env('prod').config({envname:'qa'}).dotenvConfig({quiet:true})"
    assert.equal(run(t, files, call).values[0], 'prod')
})
