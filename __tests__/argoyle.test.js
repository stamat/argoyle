import { describe, it, expect, jest } from '@jest/globals'
import Argoyle from '../index.js'

describe('option', () => {
  it('should register a boolean flag with short alias', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V', description: 'Verbose output' })
    const { flags } = cli.parse([])
    expect(flags.verbose).toBe(false)
  })

  it('should register a required-value option', () => {
    const cli = new Argoyle()
    cli.option('out', { short: 'o', value: '<path>', description: 'Output dir' })
    const { flags } = cli.parse(['--out', 'dist'])
    expect(flags.out).toBe('dist')
  })

  it('should register an optional-value option', () => {
    const cli = new Argoyle()
    cli.option('format', { short: 'f', value: '[type]', description: 'Format' })
    const { flags } = cli.parse(['--format'])
    expect(flags.format).toBe(true)
  })

  it('should consume optional value when present', () => {
    const cli = new Argoyle()
    cli.option('format', { short: 'f', value: '[type]', description: 'Format' })
    const { flags } = cli.parse(['--format', 'webp'])
    expect(flags.format).toBe('webp')
  })

  it('should use custom default value', () => {
    const cli = new Argoyle()
    cli.option('count', { value: '<n>', default: '5' })
    const { flags } = cli.parse([])
    expect(flags.count).toBe('5')
  })

  it('should default value options to null', () => {
    const cli = new Argoyle()
    cli.option('out', { value: '<path>' })
    const { flags } = cli.parse([])
    expect(flags.out).toBeNull()
  })

  it('should parse short flag', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    const { flags } = cli.parse(['-V'])
    expect(flags.verbose).toBe(true)
  })

  it('should parse short option with value', () => {
    const cli = new Argoyle()
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags } = cli.parse(['-o', 'dist'])
    expect(flags.out).toBe('dist')
  })

  it('should support callback that transforms value', () => {
    const cli = new Argoyle()
    cli.option('port', {
      value: '<n>',
      callback: (val) => parseInt(val, 10)
    })
    const { flags } = cli.parse(['--port', '3000'])
    expect(flags.port).toBe(3000)
  })

  it('should keep original value when callback returns undefined', () => {
    const cli = new Argoyle()
    let captured = null
    cli.option('mode', {
      value: '<m>',
      callback: (val) => { captured = val }
    })
    const { flags } = cli.parse(['--mode', 'dev'])
    expect(captured).toBe('dev')
    expect(flags.mode).toBe('dev')
  })

  it('should support long-only option without short', () => {
    const cli = new Argoyle()
    cli.option('dry-run', { description: 'Dry run' })
    const { flags } = cli.parse(['--dry-run'])
    expect(flags['dry-run']).toBe(true)
  })

  it('should be chainable', () => {
    const cli = new Argoyle()
    const result = cli
      .option('a', { description: 'A' })
      .option('b', { description: 'B' })
    expect(result).toBe(cli)
  })

  it('should throw when name is empty', () => {
    const cli = new Argoyle()
    expect(() => cli.option('')).toThrow('option() requires a name')
  })

  it('should throw when name is null', () => {
    const cli = new Argoyle()
    expect(() => cli.option(null)).toThrow('option() requires a name')
  })

  it('should throw when name is undefined', () => {
    const cli = new Argoyle()
    expect(() => cli.option()).toThrow('option() requires a name')
  })
})

describe('parse', () => {
  it('should collect positional arguments', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    const { positionals } = cli.parse(['-V', 'file.txt', 'other.txt'])
    expect(positionals).toEqual(['file.txt', 'other.txt'])
  })

  it('should handle mixed flags and positionals', () => {
    const cli = new Argoyle()
    cli.option('force', { short: 'f' })
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags, positionals } = cli.parse(['-f', 'input.txt', '-o', 'dist'])
    expect(flags.force).toBe(true)
    expect(flags.out).toBe('dist')
    expect(positionals).toEqual(['input.txt'])
  })

  it('should treat everything after -- as positional', () => {
    const cli = new Argoyle()
    cli.option('force', { short: 'f' })
    const { flags, positionals } = cli.parse(['--force', '--', '-f', '--unknown'])
    expect(flags.force).toBe(true)
    expect(positionals).toEqual(['-f', '--unknown'])
  })

  it('should handle -- with no arguments after it', () => {
    const cli = new Argoyle()
    cli.option('force', { short: 'f' })
    const { positionals } = cli.parse(['-f', '--'])
    expect(positionals).toEqual([])
  })

  it('should handle -- at the start', () => {
    const cli = new Argoyle()
    cli.option('force', { short: 'f' })
    const { flags, positionals } = cli.parse(['--', '-f', 'file.txt'])
    expect(flags.force).toBe(false)
    expect(positionals).toEqual(['-f', 'file.txt'])
  })

  it('should expand combined short flags', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    cli.option('force', { short: 'f' })
    const { flags } = cli.parse(['-Vf'])
    expect(flags.verbose).toBe(true)
    expect(flags.force).toBe(true)
  })

  it('should allow last combined short flag to take a value', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags } = cli.parse(['-Vo', 'dist'])
    expect(flags.verbose).toBe(true)
    expect(flags.out).toBe('dist')
  })

  it('should expand three combined short flags', () => {
    const cli = new Argoyle()
    cli.option('a', { short: 'a' })
    cli.option('b', { short: 'b' })
    cli.option('c', { short: 'c' })
    const { flags } = cli.parse(['-abc'])
    expect(flags.a).toBe(true)
    expect(flags.b).toBe(true)
    expect(flags.c).toBe(true)
  })

  it('should support a value attached to a short flag', () => {
    const cli = new Argoyle()
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags } = cli.parse(['-odist'])
    expect(flags.out).toBe('dist')
  })

  it('should support a value attached to the last flag of a cluster', () => {
    const cli = new Argoyle()
    cli.option('recursive', { short: 'r' })
    cli.option('force', { short: 'f' })
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags, positionals } = cli.parse(['-rfodist', 'file.txt'])
    expect(flags.recursive).toBe(true)
    expect(flags.force).toBe(true)
    expect(flags.out).toBe('dist')
    expect(positionals).toEqual(['file.txt'])
  })

  it('should support -key=value syntax on a clustered short flag', () => {
    const cli = new Argoyle()
    cli.option('recursive', { short: 'r' })
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags } = cli.parse(['-ro=dist'])
    expect(flags.recursive).toBe(true)
    expect(flags.out).toBe('dist')
  })

  it('should keep an attached value that starts with a dash', () => {
    const cli = new Argoyle()
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags } = cli.parse(['-o-dist'])
    expect(flags.out).toBe('-dist')
  })

  it('should support --key=value syntax', () => {
    const cli = new Argoyle()
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags } = cli.parse(['--out=dist'])
    expect(flags.out).toBe('dist')
  })

  it('should support -k=value syntax', () => {
    const cli = new Argoyle()
    cli.option('out', { short: 'o', value: '<path>' })
    const { flags } = cli.parse(['-o=dist'])
    expect(flags.out).toBe('dist')
  })

  it('should handle --key= as empty string value', () => {
    const cli = new Argoyle()
    cli.option('out', { value: '<path>' })
    const { flags } = cli.parse(['--out='])
    expect(flags.out).toBe('')
  })

  it('should handle --key=value=more preserving extra =', () => {
    const cli = new Argoyle()
    cli.option('filter', { value: '<expr>' })
    const { flags } = cli.parse(['--filter=a=b'])
    expect(flags.filter).toBe('a=b')
  })

  it('should ignore =value for boolean flags', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    const { flags } = cli.parse(['--verbose=yes'])
    expect(flags.verbose).toBe(true)
  })

  it('should not mutate the input argv array', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    cli.option('force', { short: 'f' })
    const input = ['-Vf', '--verbose=yes']
    const copy = [...input]
    cli.parse(input)
    expect(input).toEqual(copy)
  })

  it('should distinguish unset value options from explicit defaults', () => {
    const cli = new Argoyle()
    cli.option('out', { value: '<path>' })
    cli.option('format', { value: '<type>', default: '' })
    cli.option('mode', { value: '<m>', default: false })
    const { flags } = cli.parse([])
    expect(flags.out).toBeNull()
    expect(flags.format).toBe('')
    expect(flags.mode).toBe(false)
  })

  it('should throw on unknown option', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    expect(() => cli.parse(['--unknown'])).toThrow('Unknown option: --unknown')
  })

  it('should throw on unknown short option', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    expect(() => cli.parse(['-x'])).toThrow('Unknown option: -x')
  })

  it('should throw on missing required value', () => {
    const cli = new Argoyle()
    cli.option('out', { value: '<path>' })
    expect(() => cli.parse(['--out'])).toThrow('Missing value for --out')
  })

  it('should throw on missing required value when next arg is a flag', () => {
    const cli = new Argoyle()
    cli.option('out', { value: '<path>' })
    cli.option('verbose', { short: 'V' })
    expect(() => cli.parse(['--out', '-V'])).toThrow('Missing value for --out')
  })

  it('should use process.argv by default', () => {
    const cli = new Argoyle()
    cli.option('test', {})
    // Just verify it doesn't throw
    const result = cli.parse()
    expect(result).toHaveProperty('flags')
    expect(result).toHaveProperty('positionals')
  })
})

describe('stopEarly', () => {
  it('should stop parsing at first positional', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    const { flags, positionals } = cli.parse({ stopEarly: true, argv: ['-V', 'serve', '--port', '3000'] })
    expect(flags.verbose).toBe(true)
    expect(positionals).toEqual(['serve', '--port', '3000'])
  })

  it('should collect remaining args including flags as positionals', () => {
    const cli = new Argoyle()
    cli.option('force', { short: 'f' })
    const { flags, positionals } = cli.parse({ stopEarly: true, argv: ['-f', 'cmd', '-x', '--unknown', 'file.txt'] })
    expect(flags.force).toBe(true)
    expect(positionals).toEqual(['cmd', '-x', '--unknown', 'file.txt'])
  })

  it('should work with no positionals', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    const { flags, positionals } = cli.parse({ stopEarly: true, argv: ['-V'] })
    expect(flags.verbose).toBe(true)
    expect(positionals).toEqual([])
  })

  it('should stop immediately when first arg is positional', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V' })
    const { flags, positionals } = cli.parse({ stopEarly: true, argv: ['serve', '-V'] })
    expect(flags.verbose).toBe(false)
    expect(positionals).toEqual(['serve', '-V'])
  })

  it('should support chained subcommand parsing', () => {
    // mytool -V remote add origin https://example.com
    const root = new Argoyle()
    root.option('verbose', { short: 'V' })
    const { flags, positionals } = root.parse({ stopEarly: true, argv: ['-V', 'remote', 'add', 'origin', 'https://example.com'] })
    expect(flags.verbose).toBe(true)
    expect(positionals).toEqual(['remote', 'add', 'origin', 'https://example.com'])

    // Second level: remote subcommand
    const remote = new Argoyle()
    remote.option('prune', { short: 'p' })
    const { positionals: sub } = remote.parse({ stopEarly: true, argv: positionals.slice(1) })
    expect(sub).toEqual(['add', 'origin', 'https://example.com'])

    // Third level: add takes positionals
    const [name, url] = sub.slice(1)
    expect(name).toBe('origin')
    expect(url).toBe('https://example.com')
  })

  it('should support chained subcommands without root flags', () => {
    // mytool remote add origin https://example.com
    const root = new Argoyle()
    root.option('verbose', { short: 'V' })
    const { flags, positionals } = root.parse({ stopEarly: true, argv: ['remote', 'add', 'origin', 'https://example.com'] })
    expect(flags.verbose).toBe(false)
    expect(positionals).toEqual(['remote', 'add', 'origin', 'https://example.com'])

    const remote = new Argoyle()
    const { positionals: sub } = remote.parse({ stopEarly: true, argv: positionals.slice(1) })
    expect(sub).toEqual(['add', 'origin', 'https://example.com'])

    const [name, url] = sub.slice(1)
    expect(name).toBe('origin')
    expect(url).toBe('https://example.com')
  })
})

describe('line', () => {
  it('should be chainable', () => {
    const cli = new Argoyle()
    const result = cli.line('hello')
    expect(result).toBe(cli)
  })

  it('should include line text in help output', () => {
    const cli = new Argoyle()
    cli.line('Usage: mytool [options]')
    cli.option('verbose', { short: 'V', description: 'Verbose' })
    const help = cli.help()
    expect(help).toContain('Usage: mytool [options]')
  })
})

describe('help', () => {
  it('should align options', () => {
    const cli = new Argoyle()
    cli.option('verbose', { short: 'V', description: 'Verbose output' })
    cli.option('out', { short: 'o', value: '<path>', description: 'Output dir' })
    const help = cli.help()
    const lines = help.split('\n').filter(l => l.includes('--'))
    // Both description columns should start at the same position
    const descStarts = lines.map(l => l.indexOf(l.trim().split(/\s{2,}/).pop()))
    expect(new Set(descStarts).size).toBe(1)
  })

  it('should indent long-only options to align with short,long pairs', () => {
    const cli = new Argoyle()
    cli.option('force', { short: 'f', description: 'Force' })
    cli.option('dry-run', { description: 'Dry run' })
    const help = cli.help()
    expect(help).toContain('  -f, --force')
    expect(help).toContain('      --dry-run')
  })

  it('should interleave lines and options in order', () => {
    const cli = new Argoyle()
    cli.line('Header:')
    cli.option('a', { description: 'Option A' })
    cli.line('')
    cli.line('Section 2:')
    cli.option('b', { description: 'Option B' })
    const help = cli.help()
    const headerIdx = help.indexOf('Header:')
    const aIdx = help.indexOf('--a')
    const section2Idx = help.indexOf('Section 2:')
    const bIdx = help.indexOf('--b')
    expect(headerIdx).toBeLessThan(aIdx)
    expect(aIdx).toBeLessThan(section2Idx)
    expect(section2Idx).toBeLessThan(bIdx)
  })

  it('should include value text in option display', () => {
    const cli = new Argoyle()
    cli.option('out', { short: 'o', value: '<path>', description: 'Output' })
    const help = cli.help()
    expect(help).toContain('-o, --out <path>')
  })
})

describe('default --version and --help', () => {
  it('should auto-add --version when version is provided', () => {
    const cli = new Argoyle('1.2.3')
    const { flags } = cli.parse([])
    expect(flags.version).toBe(false)
    expect(flags.help).toBe(false)
  })

  it('should not auto-add --version when no version', () => {
    const cli = new Argoyle()
    cli.option('test', {})
    const { flags } = cli.parse([])
    expect(flags.version).toBeUndefined()
    expect(flags.help).toBe(false)
  })

  it('should not override user-defined --version', () => {
    let called = false
    const cli = new Argoyle('1.0.0')
    cli.option('version', {
      short: 'v',
      description: 'Custom version',
      callback: () => { called = true }
    })
    cli.parse(['--version'])
    expect(called).toBe(true)
  })

  it('should not override user-defined --help', () => {
    let called = false
    const cli = new Argoyle()
    cli.option('help', {
      short: 'h',
      description: 'Custom help',
      callback: () => { called = true }
    })
    cli.parse(['--help'])
    expect(called).toBe(true)
  })

  it('should not claim -v if already taken by a user option', () => {
    const cli = new Argoyle('1.0.0')
    cli.option('verbose', { short: 'v', description: 'Verbose' })
    const help = cli.help()
    // --version should appear without -v short alias
    expect(help).toContain('-v, --verbose')
    expect(help).toContain('    --version')
    // -v should trigger verbose, not version
    const { flags } = cli.parse(['-v'])
    expect(flags.verbose).toBe(true)
  })

  it('should not claim -h if already taken by a user option', () => {
    const cli = new Argoyle()
    cli.option('header', { short: 'h', description: 'Header' })
    const help = cli.help()
    expect(help).toContain('-h, --header')
    expect(help).toContain('    --help')
    const { flags } = cli.parse(['-h'])
    expect(flags.header).toBe(true)
  })

  it('should warn on duplicate long options', () => {
    const cli = new Argoyle()
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
    cli.option('force', { description: 'First' })
    cli.option('force', { description: 'Second' })
    expect(warn).toHaveBeenCalledWith('Warning: duplicate option --force')
    warn.mockRestore()
  })

  it('should warn on duplicate short aliases', () => {
    const cli = new Argoyle()
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
    cli.option('foo', { short: 'f', description: 'Foo' })
    cli.option('bar', { short: 'f', description: 'Bar' })
    expect(warn).toHaveBeenCalledWith('Warning: duplicate short alias -f')
    warn.mockRestore()
  })

  it('should place defaults after last option, before trailing lines', () => {
    const cli = new Argoyle('1.0.0')
    cli.option('force', { short: 'f', description: 'Force' })
    cli.line('')
    cli.line('Examples:')
    cli.line('  mytool --force')
    const help = cli.help()
    const forceIdx = help.indexOf('--force')
    const versionIdx = help.indexOf('--version')
    const helpIdx = help.indexOf('--help')
    const examplesIdx = help.indexOf('Examples:')
    expect(forceIdx).toBeLessThan(versionIdx)
    expect(versionIdx).toBeLessThan(helpIdx)
    expect(helpIdx).toBeLessThan(examplesIdx)
  })
})
