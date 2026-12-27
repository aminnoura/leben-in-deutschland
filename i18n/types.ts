import type { StringKey } from "./en";

/** A translation; any key it leaves out falls back to English. */
export type Dictionary = Partial<Record<StringKey, string>>;
