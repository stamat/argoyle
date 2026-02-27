export interface OptionConfig {
  /** Single-character short alias (used as `-x`). */
  short?: string;
  /** Value placeholder. `<name>` for required, `[name]` for optional. Omit for boolean flags. */
  value?: string;
  /** Default value. Boolean flags default to `false`, value options to `null`. */
  default?: any;
  /** Description shown in help output. */
  description?: string;
  /** Called when parsed. Return a value to transform, or `undefined` to keep original. */
  callback?: (value: any) => any;
}

export interface ParseOptions {
  /** Explicit argv array. When provided, uses this instead of `process.argv`. */
  argv?: string[];
  /** Custom offset for slicing `process.argv`. Defaults to `2` for Node.js, `1` for compiled binaries. */
  offset?: number;
  /** When `true`, stops parsing at the first positional argument. Remaining args are collected as positionals. */
  stopEarly?: boolean;
}

export interface ParseResult {
  /** Parsed option values keyed by option name. */
  flags: Record<string, any>;
  /** Non-option arguments. */
  positionals: string[];
}

/**
 * Minimal CLI argument parser with auto-generated help.
 */
export default class Argoyle {
  /**
   * @param version - Version string. When provided, auto-registers `--version` / `-v`.
   */
  constructor(version?: string);

  /**
   * Registers a CLI option.
   * @param name - Option name (used as `--name`).
   * @param opts - Option configuration.
   * @returns `this` for chaining.
   */
  option(name: string, opts?: OptionConfig): this;

  /**
   * Adds a text line to the help output.
   * @param text - Line text.
   * @returns `this` for chaining.
   */
  line(text?: string): this;

  /**
   * Returns the formatted help string.
   */
  help(): string;

  /**
   * Parses arguments.
   * @param argv - Explicit argv array, options object, or omit to use `process.argv`.
   * @throws On unknown options or missing required values.
   */
  parse(argv?: string[] | ParseOptions): ParseResult;
}
