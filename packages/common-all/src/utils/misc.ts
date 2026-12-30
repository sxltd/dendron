import normalizePath from "normalize-path";
import path from "path";

/**
 * Given a path on any platform, convert it to a unix style path. Avoid using this with absolute paths.
 */
export function normalizeUnixPath(fsPath: string): string {
  return path.posix
    ? path.posix.normalize(fsPath.replace(/\\/g, "/"))
    : normalizePath(fsPath); // `path.posix` might be not available depending on your build system. For example at the time of writing `dendron-plugin-views` does not implement a `posix` property.
}