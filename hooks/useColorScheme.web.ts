import { useEffect, useState } from "react";
import { useColorScheme as useRNColorScheme } from "react-native";

// Static rendering has no access to the browser's colour scheme, so render light first
// and switch to the real value once hydrated to keep server and client markup identical.
export function useColorScheme() {
	const [hasHydrated, setHasHydrated] = useState(false);
	const colorScheme = useRNColorScheme();

	useEffect(() => {
		setHasHydrated(true);
	}, []);

	return hasHydrated ? colorScheme : "light";
}
