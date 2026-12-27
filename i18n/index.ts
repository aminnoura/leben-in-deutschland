import { getLocales } from "expo-localization";
import { useCallback } from "react";
import { AppLanguage, useStudySettings } from "@/state/study";
import ar from "./ar";
import de from "./de";
import en, { StringKey } from "./en";
import fa from "./fa";
import ru from "./ru";
import tr from "./tr";
import type { Dictionary } from "./types";
import uk from "./uk";

// Any key a language leaves out falls back to English.
const dictionaries: Record<AppLanguage, Dictionary> = { en, de, fa, ar, tr, ru, uk };

export const APP_LANGUAGES: { value: AppLanguage; label: string }[] = [
	{ value: "en", label: "English" },
	{ value: "de", label: "Deutsch" },
	{ value: "fa", label: "فارسی" },
	{ value: "ar", label: "العربية" },
	{ value: "tr", label: "Türkçe" },
	{ value: "ru", label: "Русский" },
	{ value: "uk", label: "Українська" },
];

export const RTL_LANGUAGES: AppLanguage[] = ["fa", "ar"];

export const isRtl = (language: AppLanguage) => RTL_LANGUAGES.includes(language);

export function deviceLanguage(): AppLanguage {
	const code = getLocales()[0]?.languageCode ?? "en";
	return (APP_LANGUAGES.find((l) => l.value === code)?.value ?? "en") as AppLanguage;
}

export function translate(language: AppLanguage, key: StringKey, vars?: Record<string, string | number>) {
	const template = dictionaries[language][key] ?? en[key];
	if (!vars) return template;
	return template.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? `{${name}}`));
}

export function useLanguage(): AppLanguage {
	return useStudySettings().appLanguage ?? deviceLanguage();
}

/** Returns `t(key, vars)` for the current app language. */
export function useT() {
	const language = useLanguage();
	return useCallback(
		(key: StringKey, vars?: Record<string, string | number>) => translate(language, key, vars),
		[language],
	);
}

export type { StringKey };
