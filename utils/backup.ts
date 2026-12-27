import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as Updates from "expo-updates";
import { DevSettings, Platform } from "react-native";

const APP_ID = "leben-in-deutschland";
const BACKUP_VERSION = 1;

// Everything that makes up a user's progress and preferences.
const BACKUP_KEYS = [
	"@user_answers",
	"@catalog_version",
	"@selected_state",
	"@selected_translate",
	"@theme_preference",
	"@answer_history",
	"@bookmarks",
	"@exam_history",
	"@daily_activity",
	"@study_settings",
];

type Backup = { app: typeof APP_ID; version: number; exportedAt: string; data: Record<string, string> };

const fileName = () => `leben-in-deutschland-backup-${new Date().toISOString().slice(0, 10)}.json`;

export async function exportProgress() {
	const pairs = await AsyncStorage.multiGet(BACKUP_KEYS);
	const data: Record<string, string> = {};
	for (const [key, value] of pairs) if (value !== null) data[key] = value;
	const backup: Backup = { app: APP_ID, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data };
	const json = JSON.stringify(backup);

	if (Platform.OS === "web") {
		const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
		const link = document.createElement("a");
		link.href = url;
		link.download = fileName();
		link.click();
		URL.revokeObjectURL(url);
		return;
	}

	const file = new File(Paths.cache, fileName());
	if (file.exists) file.delete();
	file.create();
	await file.write(json);
	await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json" });
}

/** Lets the user pick a backup file. Returns null if cancelled; throws if the file is not a valid backup. */
export async function pickBackup(): Promise<Backup | null> {
	const result = await DocumentPicker.getDocumentAsync({ type: ["application/json", "text/plain", "*/*"], copyToCacheDirectory: true });
	if (result.canceled || !result.assets?.length) return null;
	const asset = result.assets[0];
	const text = Platform.OS === "web" && asset.file ? await asset.file.text() : await new File(asset.uri).text();

	const parsed = JSON.parse(text) as Partial<Backup>;
	if (parsed?.app !== APP_ID || typeof parsed.data !== "object" || parsed.data === null) {
		throw new Error("invalid backup");
	}
	for (const [key, value] of Object.entries(parsed.data)) {
		if (!BACKUP_KEYS.includes(key) || typeof value !== "string") throw new Error("invalid backup");
	}
	return parsed as Backup;
}

/** Replaces the stored progress with the backup and restarts the app so every screen reloads it. */
export async function restoreBackup(backup: Backup) {
	await AsyncStorage.multiRemove(BACKUP_KEYS);
	await AsyncStorage.multiSet(Object.entries(backup.data));
	if (Platform.OS === "web") {
		window.location.reload();
	} else if (__DEV__) {
		DevSettings.reload();
	} else {
		await Updates.reloadAsync();
	}
}
