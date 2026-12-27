import React from "react";
import { Platform, View } from "react-native";
import { CopilotStep, walkthroughable } from "react-native-copilot";

const WalkthroughView = walkthroughable(View);

/** Highlights its child during the first-launch tour. The tour is not shown on web. */
export function TourStep({ order, name, text, children }: { order: number; name: string; text: string; children: React.ReactNode }) {
	if (Platform.OS === "web") return <>{children}</>;
	return (
		<CopilotStep order={order} name={name} text={text}>
			<WalkthroughView>{children}</WalkthroughView>
		</CopilotStep>
	);
}
