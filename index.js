/**
 * Minimal CLI argument parser with auto-generated help.
 */
export default class Argoyle {
  /**
   * @param {string} [version] - Version string. When provided, auto-registers `--version` / `-v`.
   */
  constructor(version) {
    this.version = version ?? null
    this.entries = []
    this.longMap = new Map()
    this.shortMap = new Map()
    this._defaultsAdded = false
  }

  /**
   * Registers a CLI option.
   * @param {string} name - Option name (used as `--name`).
   * @param {object} [opts]
   * @param {string} [opts.short] - Single-character short alias (used as `-x`).
   * @param {string} [opts.value] - Value placeholder. `<name>` for required, `[name]` for optional. Omit for boolean flags.
   * @param {*} [opts.default] - Default value. Boolean flags default to `false`, value options to `null`.
   * @param {string} [opts.description] - Description shown in help output.
   * @param {function} [opts.callback] - Called when parsed. Receives the parsed value (`true` for boolean flags, a string for value options). Return a value to transform, or `undefined` to keep original.
   * @returns {this}
   */
  option(name, opts = {}) {
    if (!name) throw new Error('option() requires a name')
    const long = '--' + name
    const short = opts.short ? '-' + opts.short : null
    const valueText = opts.value || null
    const hasValue = valueText != null
    const defaultValue = 'default' in opts ? opts.default : (hasValue ? null : false)

    const opt = {
      type: 'option',
      short,
      long,
      valueText,
      default: defaultValue,
      description: opts.description || '',
      callback: opts.callback
    }
    this.entries.push(opt)

    if (this.longMap.has(long)) console.warn(`Warning: duplicate option ${long}`)
    this.longMap.set(long, opt)
    if (short) {
      if (this.shortMap.has(short)) console.warn(`Warning: duplicate short alias ${short}`)
      this.shortMap.set(short, opt)
    }

    return this
  }

  /**
   * Adds a text line to the help output.
   * @param {string} [text=''] - Line text.
   * @returns {this}
   */
  line(text = '') {
    this.entries.push({ type: 'line', text })
    return this
  }

  _ensureDefaults() {
    if (this._defaultsAdded) return
    this._defaultsAdded = true

    // Insert after last user-defined option, before trailing lines
    let insertIdx = this.entries.length
    for (let i = this.entries.length - 1; i >= 0; i--) {
      if (this.entries[i].type === 'option') {
        insertIdx = i + 1
        break
      }
    }

    const defaults = []

    if (this.version && !this.longMap.has('--version')) {
      const short = this.shortMap.has('-v') ? null : '-v'
      const opt = {
        type: 'option',
        short,
        long: '--version',
        valueText: null,
        default: false,
        description: 'Show version',
        callback: () => {
          console.log(this.version)
          process.exit(0)
        }
      }
      defaults.push(opt)
      this.longMap.set('--version', opt)
      if (short) this.shortMap.set(short, opt)
    }

    if (!this.longMap.has('--help')) {
      const short = this.shortMap.has('-h') ? null : '-h'
      const opt = {
        type: 'option',
        short,
        long: '--help',
        valueText: null,
        default: false,
        description: 'Show help',
        callback: () => {
          console.log(this.help())
          process.exit(0)
        }
      }
      defaults.push(opt)
      this.longMap.set('--help', opt)
      if (short) this.shortMap.set(short, opt)
    }

    this.entries.splice(insertIdx, 0, ...defaults)
  }

  /**
   * Returns the formatted help string.
   * @returns {string}
   */
  help() {
    this._ensureDefaults()

    const lines = []

    const optEntries = this.entries.filter(e => e.type === 'option').map(opt => {
      let left = ''
      if (opt.short && opt.long) {
        left = `${opt.short}, ${opt.long}`
      } else if (opt.long) {
        left = `    ${opt.long}`
      } else {
        left = `${opt.short}`
      }
      if (opt.valueText) left += ` ${opt.valueText}`
      return { opt, left }
    })

    const maxLeft = optEntries.length > 0
      ? Math.max(...optEntries.map(e => e.left.length))
      : 0

    const leftMap = new Map(optEntries.map(e => [e.opt, e.left]))

    for (const entry of this.entries) {
      if (entry.type === 'line') {
        lines.push(entry.text)
      } else {
        const left = leftMap.get(entry)
        lines.push('  ' + left.padEnd(maxLeft + 2) + entry.description)
      }
    }

    return lines.join('\n')
  }

  _resolveArgv(argv) {
    const opts = !Array.isArray(argv) && argv != null && typeof argv === 'object' ? argv : null

    if (opts || argv == null) {
      if (opts?.argv) {
        argv = opts.argv.slice()
      } else {
        const offset = opts?.offset ?? (process.argv[0] === process.execPath ? 2 : 1)
        argv = process.argv.slice(offset)
      }
    } else {
      argv = argv.slice()
    }

    const stopEarly = opts?.stopEarly ?? false

    return { argv, stopEarly }
  }

  _expandArg(argv, i) {
    const arg = argv[i]

    // Short cluster: `-abc` -> `-a -b -c`. Expansion stops at the first short
    // that takes a value; the rest of the characters become its attached value,
    // so `-odist` -> `-o=dist` and `-rfo dist` -> `-r -f -o dist`.
    if (arg.length > 2 && arg[0] === '-' && arg[1] !== '-' && arg[1] !== '=') {
      const expanded = []

      for (let c = 1; c < arg.length; c++) {
        if (arg[c] === '=') {
          expanded[expanded.length - 1] += arg.slice(c)
          break
        }

        const short = '-' + arg[c]
        expanded.push(short)

        const rest = arg.slice(c + 1)
        if (rest && this.shortMap.get(short)?.valueText) {
          expanded[expanded.length - 1] += rest[0] === '=' ? rest : '=' + rest
          break
        }
      }

      argv.splice(i, 1, ...expanded)
    }

    if (argv[i].includes('=') && argv[i][0] === '-') {
      const eqIdx = argv[i].indexOf('=')
      const eqValue = argv[i].slice(eqIdx + 1)
      argv[i] = argv[i].slice(0, eqIdx)
      return eqValue
    }

    return null
  }

  _consumeValue(opt, argv, i, eqValue) {
    let value

    if (!opt.valueText) {
      value = true
    } else if (eqValue != null) {
      value = eqValue
    } else if (opt.valueText.startsWith('[')) {
      const next = argv[i + 1]
      if (next && !next.startsWith('-')) {
        value = next
        i++
      } else {
        value = true
      }
    } else {
      const next = argv[i + 1]
      if (!next || next.startsWith('-')) {
        throw new Error(`Missing value for ${opt.long || opt.short}`)
      }
      value = next
      i++
    }

    if (opt.callback) {
      const result = opt.callback(value)
      if (result !== undefined) value = result
    }

    return { value, i }
  }

  _keyFor(opt) {
    if (opt.long) return opt.long.replace(/^--/, '')
    if (opt.short) return opt.short.replace(/^-/, '')
    return null
  }

  /**
   * Parses arguments.
   * @param {string[]|object} [argv] - Explicit argv array, options object, or omit to use `process.argv`.
   * @param {number} [argv.offset] - Custom offset for slicing `process.argv`. Defaults to `2` for Node.js, `1` for compiled binaries.
   * @param {boolean} [argv.stopEarly] - When `true`, stops parsing at the first positional argument. Remaining args are collected as positionals.
   * @returns {{ flags: object, positionals: string[] }}
   * @throws {Error} On unknown options or missing required values.
   */
  parse(argv) {
    const resolved = this._resolveArgv(argv)
    argv = resolved.argv
    const stopEarly = resolved.stopEarly
    this._ensureDefaults()

    const flags = {}
    const positionals = []

    for (const entry of this.entries) {
      if (entry.type !== 'option') continue
      const key = this._keyFor(entry)
      if (key) flags[key] = entry.default
    }

    for (let i = 0; i < argv.length; i++) {
      if (argv[i] === '--') {
        positionals.push(...argv.slice(i + 1))
        break
      }

      const eqValue = this._expandArg(argv, i)
      const opt = this.longMap.get(argv[i]) || this.shortMap.get(argv[i])

      if (opt) {
        const key = this._keyFor(opt)
        const consumed = this._consumeValue(opt, argv, i, eqValue)
        i = consumed.i
        if (key) flags[key] = consumed.value
      } else if (argv[i].startsWith('-')) {
        throw new Error(`Unknown option: ${argv[i]}`)
      } else {
        positionals.push(argv[i])
        if (stopEarly) {
          positionals.push(...argv.slice(i + 1))
          break
        }
      }
    }

    return { flags, positionals }
  }
}
