import { Alert, Platform } from "react-native";

/** Cross-platform confirm dialog — Alert.alert button callbacks never fire on web. */
export function confirm(
	title: string,
	message: string,
	confirmText: string,
	onConfirm: () => void,
	cancelText = "Cancel",
) {
	if (Platform.OS === "web") {
		if (window.confirm(`${title}\n\n${message}`)) onConfirm();
		return;
	}
	Alert.alert(title, message, [
		{ text: cancelText, style: "cancel" },
		{ text: confirmText, style: "destructive", onPress: onConfirm },
	]);
}
