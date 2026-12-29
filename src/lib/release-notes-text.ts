/**
 * Which part of a release's notes to show. The changelog ships inside the app, so the
 * notes of the version that is running can be read again after updating, and offline.
 */

import changelog from "../../CHANGELOG.md?raw";

/** The changelog section of `version`, or null when it has none. */
export function notesOf(version: string): string | null {
  const start = changelog.indexOf(`## [${version}]`);
  if (start < 0) return null;
  const body = changelog.slice(changelog.indexOf("\n", start) + 1);
  const end = body.search(/^## \[/m);
  return (end < 0 ? body : body.slice(0, end)).trim() || null;
}

/**
 * Keeps the reader's language. Notes are Vietnamese with an `### English` part at the
 * end; the footer that the release page adds after a rule is about opening a downloaded
 * app, which someone reading this inside the app has already done.
 */
export function inLanguage(notes: string, language: "en" | "vi"): string {
  const text = notes.replace(/\r\n/g, "\n").split(/^---$/m)[0];
  const [vietnamese, english] = text.split(/^### English[ \t]*$/m);
  // Releases before 0.4.0 have one language only.
  return (language === "en" && english ? english : vietnamese).trim();
}
