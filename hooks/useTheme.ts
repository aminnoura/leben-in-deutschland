import { createContext, useContext, useMemo } from "react";
import { Palette, ThemeColors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/useColorScheme";

export type ThemePreference = "system" | "light" | "dark";

export const ThemePreferenceContext = createContext<{
	preference: ThemePreference;
	setPreference: (preference: ThemePreference) => void;
}>({ preference: "system", setPreference: () => {} });

export const useThemePreference = () => useContext(ThemePreferenceContext);

export function resolveScheme(system: string | null | undefined, preference: ThemePreference) {
	if (preference !== "system") return preference;
	return system === "dark" ? "dark" : "light";
}

export function useTheme() {
	const system = useColorScheme();
	const { preference } = useThemePreference();
	const scheme = resolveScheme(system, preference);
	return { scheme, colors: Palette[scheme] } as const;
}

/** Builds a themed style hook; styles are recomputed only when the colour scheme changes. */
export function makeStyles<T>(factory: (c: ThemeColors) => T) {
	return function useStyles() {
		const { colors } = useTheme();
		return useMemo(() => factory(colors), [colors]);
	};
}
