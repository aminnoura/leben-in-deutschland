import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const REMINDER_ID = "daily-practice-reminder";
const CHANNEL_ID = "reminders";

export const remindersSupported = Platform.OS !== "web";

/** Schedules (or replaces) the daily practice reminder. Returns false if notifications are not allowed. */
export async function scheduleDailyReminder(hour: number, minute: number, title: string, body: string) {
	if (!remindersSupported) return false;
	let { granted } = await Notifications.getPermissionsAsync();
	if (!granted) ({ granted } = await Notifications.requestPermissionsAsync());
	if (!granted) return false;

	if (Platform.OS === "android") {
		await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
			name: "Practice reminders",
			importance: Notifications.AndroidImportance.DEFAULT,
		});
	}
	await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
	await Notifications.scheduleNotificationAsync({
		identifier: REMINDER_ID,
		content: { title, body },
		trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL_ID },
	});
	return true;
}

export async function cancelDailyReminder() {
	if (!remindersSupported) return;
	await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});
}
