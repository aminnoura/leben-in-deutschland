import React from "react";
import { Platform, Switch, View } from "react-native";
import { useTheme } from "@/hooks/useTheme";

// react-native-web draws the switch's track and thumb apart in right-to-left pages, so keep it LTR there.
const webLtr = Platform.OS === "web" ? ({ dir: "ltr" } as object) : {};

export function Toggle({ value, onValueChange }: { value: boolean; onValueChange: (v: boolean) => void }) {
	const { colors } = useTheme();
	return (
		<View {...webLtr}>
			<Switch
				value={value}
				onValueChange={onValueChange}
				trackColor={{ true: colors.primary, false: colors.border }}
				thumbColor="#FFFFFF"
				ios_backgroundColor={colors.border}
				// react-native-web only: otherwise the "on" thumb is teal.
				{...({ activeThumbColor: "#FFFFFF" } as object)}
			/>
		</View>
	);
}
