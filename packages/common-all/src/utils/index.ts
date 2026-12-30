// TODO: remove this disable once we deprecate old site config.
/* eslint-disable camelcase */
import GithubSlugger from "github-slugger";
import _ from "lodash";
import minimatch from "minimatch";
import path from "path";
import normalizePath from "normalize-path";
import querystring from "querystring";
import semver from "semver";
import { DateTime } from "../exports";
import { LruCache } from "../util/cache/lruCache";
import { COLORS_LIST } from "../colors";
import SparkMD5 from "spark-md5";

import { NoteChangeEntry, NoteProps } from "../types";

export {
  ok,
  Ok,
  err,
  Err,
  Result,
  okAsync,
  errAsync,
  ResultAsync,
  fromThrowable,
  fromPromise,
  fromSafePromise,
} from "neverthrow";

export * from "./lookup";
export * from "./publishUtils";
export * from "./vscode-utils";
export * from "./configUtils";

/**
 * Dendron utilities
 */
export class DUtils {
  static minimatch = minimatch;
  static semver = semver;
  static querystring = querystring;
}

export const getSlugger = () => {
  return new GithubSlugger();
};

/**
 * determine if given parameter is numeric
 * https://stackoverflow.com/questions/18082/validate-decimal-numbers-in-javascript-isnumeric/1830844#1830844
 * @param n
 * @returns boolean
 */
export const isNumeric = (n: any) => {
  // eslint-disable-next-line no-restricted-globals, radix
  return !isNaN(parseInt(n)) && isFinite(n);
};

export function isBlockAnchor(anchor?: string): boolean {
  // not undefined, not an empty string, and the first character is ^
  return !!anchor && anchor[0] === "^";
}

export function isLineAnchor(anchor?: string): boolean {
  // not undefined, not an empty string, and the first character is L, and is followed by numbers
  return !!anchor && /L\d+/.test(anchor);
}

/** A type guard for things that are not undefined.
 *
 * This is equivalent to !_.isUndefined(), except that it provides a type guard
 * ensuring the parameter is not undefined. This is useful when filtering:
 *
 * function foo(list: (string | undefined)[]) {
 *   const stringsOnly = list.filter(isNotUndefined);
 * }
 *
 * This will give stringsOnly the type string[]. Without the type guard, it would have
 * received the type (string | undefined)[] despite the fact that we filtered out undefined.
 */
export function isNotUndefined<T>(t: T | undefined): t is T {
  return !_.isUndefined(t);
}

export function isNotNull<T>(t: T | null): t is T {
  return !_.isNull(t);
}

/**
 * Check if the value u is a falsy value.
 */
export function isFalsy(u: any): boolean {
  if (_.isBoolean(u)) {
    return u === false;
  }
  return _.some([_.isUndefined(u), _.isEmpty(u), _.isNull(u)]);
}

/** Calculates a basic integer hash for the given string.
 *
 * This is very unsafe, do not rely on this for anything where collisions are bad.
 *
 * Adapted from https://github.com/darkskyapp/string-hash.
 * Originally released under CC0 1.0 Universal (CC0 1.0) Public Domain Dedication.
 */
function basicStringHash(text: string) {
  // eslint-disable-next-line no-bitwise
  return (
    // eslint-disable-next-line no-bitwise
    _.reduce(
      text,
      (prev, curr) => {
        return prev + curr.charCodeAt(0);
      },
      5381
    ) >>>
    // JavaScript does bitwise operations (like XOR, above) on 32-bit signed
    // integers. Since we want the results to be always positive, convert the
    // signed int to an unsigned by doing an unsigned bitshift.
    0
  );
}

/** Given a string, return a random color as a HTML color code.
 *
 * The same string will always generate the same color, and different strings will get different random colors.
 */
export function randomColor(text: string) {
  return COLORS_LIST[basicStringHash(text) % COLORS_LIST.length];
}

/** Only some colors are recognized, other colors will be returned without being modified.
 *
 * Examples of recognized colors:
 * * #45AB35
 * * rgb(123, 23, 45)
 * * rgb(123 23 45)
 * * hsl(123, 23%, 45%)
 * * hsl(123 23% 45%)
 *
 * This function does not verify that the input colors are valid, but as long as a valid color is passed in
 * it will not generate an invalid color.
 *
 * @param color
 * @param translucency A number between 0 and 1, with 0 being fully transparent and 1 being fully opaque.
 * @returns
 */
export function makeColorTranslucent(color: string, translucency: number) {
  let match = color.match(/^#[\dA-Fa-f]{6}$/);
  if (match) return `${color}${(translucency * 255).toString(16)}`;
  match = color.match(/^((rgb|hsl)\( *[\d.]+ *, *[\d.]+%? *, *[\d.]+%? *)\)$/);
  if (match) return `${match[1]}, ${translucency})`;
  match = color.match(/^((rgb|hsl)\( *[\d.]+ *[\d.]+%? *[\d.]+%? *)\)$/);
  if (match) return `${match[1]} / ${translucency})`;

  return color;
}

/** Memoizes function results, but allows a custom function to decide if the
 * value needs to be recalculated.
 *
 * This function pretty closely reproduces the memoize function of Lodash,
 * except that it allows a custom function to override whether a cached value
 * should be updated.
 *
 * Similar to the lodash memoize, the backing cache is exposed with the
 * `memoizedFunction.cache`. You can use this
 *
 * @param fn The function that is being memoized. This function will run when
 * the cache needs to be updated.
 * @param keyFn A function that given the inputs to `fn`, returns a key. Two
 * inputs that will have the same output should resolve to the same key. The key
 * may be anything, but it's recommended to use something simple like a string
 * or integer. By default, the first argument to `fn` is stringified and used as
 * the key (similar to lodash memoize)
 * @param shouldUpdate If this function returns true, the wrapped function will
 * run again and the cached value will update. `shouldUpdate` is passed the
 * cached result, and the new inputs. By default, it will only update if there
 * is a cache miss.
 * @param maxCache The maximum number of items to cache.
 */
export function memoize<Inputs extends any[], Key, Output>({
  fn,
  keyFn = (...args) => args[0].toString(),
  shouldUpdate = () => false,
  maxCache = 64,
}: {
  fn: (...args: Inputs) => Output;
  keyFn?: (...args: Inputs) => Key;
  shouldUpdate?: (previous: Output, ...args: Inputs) => boolean;
  maxCache?: number;
}): (...args: Inputs) => Output {
  const wrapped = function memoize(...args: Inputs) {
    const key = keyFn(...args);
    let value: Output | undefined = wrapped.cache.get(key);
    if (value === undefined || shouldUpdate(value, ...args)) {
      wrapped.cache.drop(key);
      value = fn(...args);
      wrapped.cache.set(key, value);
    }
    return value;
  };
  wrapped.cache = new LruCache<Key, Output>({ maxItems: maxCache });
  return wrapped;
}
export class FIFOQueue<T> {
  private _internalQueue: T[] = [];

  public constructor(init?: T[]) {
    if (init) this._internalQueue = init;
  }

  public enqueue(item: T) {
    this._internalQueue.push(item);
  }

  public enqueueAll(items: T[]) {
    for (const item of items) this.enqueue(item);
  }

  public dequeue() {
    return this._internalQueue.shift();
  }

  public get length() {
    return this._internalQueue.length;
  }
}

/** Similar to lodash `_.groupBy`, except not limited to string keys. */
export function groupBy<K, V>(
  collection: V[],
  iteratee: (value: V, index: number) => K
): Map<K, V[]> {
  const map = new Map<K, V[]>();
  collection.forEach((value, index) => {
    const key = iteratee(value, index);
    let group = map.get(key);
    if (group === undefined) {
      group = [];
      map.set(key, group);
    }
    group.push(value);
  });
  return map;
}

export function mapValues<K, I, O>(
  inMap: Map<K, I>,
  applyFn: (valueIn: I) => O
): Map<K, O> {
  const outMap = new Map<K, O>();
  for (const [key, value] of inMap.entries()) {
    outMap.set(key, applyFn(value));
  }
  return outMap;
}

/** Throttles a given async function so that it is only executed again once the first execution is complete.
 *
 * Similar to lodash _.throttle, except that:
 * 1. It's aware of the inputs, and will only throttle calls where `keyFn` returns the same key for the inputs of that call.
 * 2. Rather than a set timeout, it will keep throttling until the first async call is complete or if set, the `maxTimeout` is reached.
 *
 * @param fn The function to throttle.
 * @param keyFn A function that takes the inputs to an `fn` call and turns them into an identifying key, where to calls with same input will have the same key.
 * @param timeout Optional, in ms. If set, the throttle will not throttle for more than this much time. Once the timeout is reached, the next call will be allowed to execute.
 * @returns The throttled function. This function will return its results if it got executed, or undefined it it was throttled.
 */
export function throttleAsyncUntilComplete<I extends any[], O>({
  fn,
  keyFn,
  timeout,
}: {
  fn: (...args: I) => Promise<O>;
  keyFn: (...args: I) => string | number;
  timeout?: number;
}): (...args: I) => Promise<O | undefined> {
  const lastStarted = new Map<ReturnType<typeof keyFn>, number>();
  return async (...args: I) => {
    const key = keyFn(...args);
    const last = lastStarted.get(key);
    if (
      last === undefined ||
      (timeout !== undefined && Date.now() - last > timeout)
    ) {
      // Function was never run with this input before or it timed out, re-run it
      lastStarted.set(key, Date.now());
      let out: O;
      try {
        out = await fn(...args);
      } finally {
        lastStarted.delete(key);
      }
      return out;
    }
    return undefined;
  };
}

type DebounceStates = "timeout" | "execute" | "trailing";
type DebounceStateMap = Map<string | number, DebounceStates>;

/** Debounces a given async function so that it is only executed again once the first execution is complete.
 *
 * Similar to lodash _.debounce, except that:
 * 1. It's aware of the inputs, and will only debounce calls where `keyFn` returns the same key for the inputs of that call.
 * 2. In addition to the timeout, it will also debouce calls while the async function is executing.
 *
 * Differently from `throttleAsyncUntilComplete`, this will wait for the timeout to expire before running the function for the first time.
 * Additionally, if any calls occur while the function is being executed and `trailing` is set,
 * another timeout and execution will happen once the current execution is done.
 * For example, consider this timeline where the arrows are calls to the debounced function.
 *
 * ```
 * +---------+---------+---------+---------+
 * | timeout | execute | timeout | execute |
 * +---------+---------+---------+---------+
 * ^   ^   ^     ^
 * ```
 * The timeout starts at first function call, all calls during that time are debounced, and the function finally executes after the timeout.
 * Because another function call happens during the execution of the async function, another timeout and execution trigger right after the
 * first is done (this will only happen if trailing is set). After that point, no more function calls occur so no more timeouts or executions happen.
 *
 * **Check `windowDecorations.ts` for an example of how this is used. It was primarily purpose-built for that.
 *
 * @param fn The function to debounce.
 * @param keyFn A function that takes the inputs to an `fn` call and turns them into an identifying key, where to calls with same input will have the same key.
 * @param timeout In ms. The function will not execute until this much time has passed. In other words, there will be at least this much time between executions.
 * @param trailing Optional. If set, an additional execution will be done to respond to calls during the execute phase.
 * @returns An object containing the debounced function, and the
 */
export function debounceAsyncUntilComplete<I extends any[], O>({
  fn,
  keyFn,
  timeout,
  trailing,
}: {
  fn: (...args: I) => Promise<O>;
  keyFn: (...args: I) => string | number;
  timeout: number;
  trailing?: boolean;
}): {
  debouncedFn: (...args: I) => void;
  states: DebounceStateMap;
} {
  const states: DebounceStateMap = new Map();
  const debouncedFn = async (...args: I) => {
    const key = keyFn(...args);
    const state = states.get(key);
    if (state === "timeout" || state === "trailing") {
      // Another execution is already scheduled
      return;
    } else if (state === "execute" && trailing) {
      // Currently executing, and configured for a trailing execution
      states.set(key, "trailing");
    } else {
      // Not currently executing or scheduled, schedule now
      states.set(key, "timeout");
      setTimeout(async () => {
        // timeout done, start executing
        states.set(key, "execute");
        try {
          await fn(...args);
        } finally {
          const lastState = states.get(key);
          // execution complete, mark as not executing
          states.delete(key);
          if (lastState === "trailing") {
            // but if we had a trailing execution scheduled, do that
            debouncedFn(...args);
          }
        }
      }, timeout);
    }
  };
  return { debouncedFn, states };
}

export function genHash(contents: any) {
  return SparkMD5.hash(contents); // OR raw hash (binary string)
}

export class TagUtils {
  /** Removes `oldTag` from the frontmatter tags of `note` and replaces it with `newTag`, if any. */
  static replaceTag({
    note,
    oldTag,
    newTag,
  }: {
    note: NoteProps;
    oldTag: string;
    newTag?: string;
  }) {
    if (_.isUndefined(note.tags) || _.isString(note.tags)) {
      note.tags = newTag;
    } else {
      const index = _.findIndex(note.tags, (tag) => tag === oldTag);
      if (newTag) {
        if (index >= 0) {
          note.tags[index] = newTag;
        } else {
          // Weird, can't find the old tag. Add the new one anyway.
          note.tags.push(newTag);
        }
      } else {
        _.pull(note.tags, oldTag);
      }
    }
  }
}

/** Makes a single property within a type optional.
 *
 * Example:
 * ```ts
 * function foo(note: Optional<NoteProps, "title">) {
 *   let title = note.title;
 *   if (title === undefined) title = "default title";
 *   // ...
 * }
 * ```
 */
export type Optional<T, K extends keyof T> = Pick<Partial<T>, K> & Omit<T, K>;

/**
 * simple Option type
 * See https://en.wikipedia.org/wiki/Option_type
 */
export type Option<T> = T | undefined;

/** Makes a single property within a type required. */
export type NonOptional<T, K extends keyof T> = Pick<Required<T>, K> &
  Omit<T, K>;



/**
 * Make name safe for dendron
 * @param name
 * @param opts
 */
export function cleanName(name: string): string {
  name = name
    .replace(new RegExp(_.escapeRegExp(path.sep), "g"), ".")
    .toLocaleLowerCase();
  name = name.replace(/ /g, "-");
  return name;
}

/**
 * Given a path on any platform, convert it to a unix style path. Avoid using this with absolute paths.
 */
export function normalizeUnixPath(fsPath: string): string {
  return path.posix
    ? path.posix.normalize(fsPath.replace(/\\/g, "/"))
    : normalizePath(fsPath); // `path.posix` might be not available depending on your build system. For example at the time of writing `dendron-plugin-views` does not implement a `posix` property.
}

/** Wrapper(s) for easier testing, to wrap functions where we don't want to mock the global function. */
export class Wrap {
  /** A useless wrapper around `setTimeout`. Useful for testing.
   *
   * If you are testing code that uses `setTimeout`, you can switch that code over to this wrapper instead,
   * and then mock the wrapper. We can't entirely mock `setTimeout` because that seems to break VSCode.
   */
  static setTimeout(
    callback: (...args: any[]) => void,
    ms: number,
    ...args: any[]
  ) {
    return setTimeout(callback, ms, ...args);
  }
}

/**
 * Gets the appropriately formatted title for a journal note, given the full
 * note name and the configured date format.
 * @param noteName note name like 'daily.journal.2021.01.01'
 * @param dateFormat - should be gotten from Journal Config's 'dateFormat'
 * @returns formatted title, or undefined if the journal title could not be parsed.
 */
export function getJournalTitle(
  noteName: string,
  dateFormat: string
): string | undefined {
  let title = noteName.split(".");

  while (title.length > 0) {
    const attemptedParse = DateTime.fromFormat(title.join("."), dateFormat);
    if (attemptedParse.isValid) {
      return title.join("-");
    }

    title = title.length > 1 ? title.slice(1) : [];
  }

  return undefined;
}

/**
 * Helper function to get a subset of NoteChangeEntry's matching a
 * particular status from an array
 * @param entries
 * @param status
 * @returns
 */
export function extractNoteChangeEntriesByType(
  entries: NoteChangeEntry[],
  status: "create" | "delete" | "update"
): NoteChangeEntry[] {
  return entries.filter((entry) => entry.status === status);
}

export function extractNoteChangeEntryCountByType(
  entries: NoteChangeEntry[],
  status: "create" | "delete" | "update"
): number {
  return extractNoteChangeEntriesByType(entries, status).length;
}

export function extractNoteChangeEntryCounts(entries: NoteChangeEntry[]): {
  createdCount: number;
  deletedCount: number;
  updatedCount: number;
} {
  return {
    createdCount: extractNoteChangeEntryCountByType(entries, "create"),
    deletedCount: extractNoteChangeEntryCountByType(entries, "delete"),
    updatedCount: extractNoteChangeEntryCountByType(entries, "update"),
  };
}

export function globMatch(patterns: string[] | string, fname: string): boolean {
  if (_.isString(patterns)) {
    return minimatch(fname, patterns);
  }
  return _.some(patterns, (pattern) => minimatch(fname, pattern));
}
