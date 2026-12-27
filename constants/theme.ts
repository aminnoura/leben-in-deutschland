import { Platform } from "react-native";

export const Brand = {
	navy: "#10163F",
	navyLight: "#2B3C9E",
	black: "#1B1B1F",
	red: "#E3242B",
	gold: "#FFC400",
};

const light = {
	background: "#F4F5FA",
	surface: "#FFFFFF",
	surfaceAlt: "#EEF0F7",
	border: "#E2E5EF",
	text: "#0F1430",
	textMuted: "#5A6182",
	textSubtle: "#8D93AD",
	primary: "#3149D6",
	/** Primary used for text and icons (needs more contrast than a fill on dark backgrounds). */
	primaryText: "#3149D6",
	primarySoft: "#E7EBFF",
	onPrimary: "#FFFFFF",
	success: "#12A150",
	successSoft: "#E2F6EA",
	danger: "#E5383B",
	dangerSoft: "#FDE8E8",
	warning: "#D98E00",
	warningSoft: "#FFF3D4",
	overlay: "rgba(10, 14, 40, 0.45)",
	shadow: "#1B2250",
};

const dark: typeof light = {
	background: "#07080B",
	surface: "#11131A",
	surfaceAlt: "#1A1D26",
	border: "#252A37",
	text: "#EEF0F6",
	textMuted: "#9AA1B5",
	textSubtle: "#858CA3",
	primary: "#5B67F0",
	primaryText: "#A9B1FF",
	primarySoft: "#1C2048",
	onPrimary: "#FFFFFF",
	success: "#2BD47D",
	successSoft: "#0F2A1F",
	danger: "#FF5C61",
	dangerSoft: "#2E1419",
	warning: "#FFC53D",
	warningSoft: "#2E2610",
	overlay: "rgba(0, 0, 0, 0.7)",
	shadow: "#000000",
};

export const Palette = { light, dark };
export type ThemeColors = typeof light;

export const Fonts = {
	regular: "Inter_400Regular",
	medium: "Inter_500Medium",
	semibold: "Inter_600SemiBold",
	bold: "Inter_700Bold",
	extrabold: "Inter_800ExtraBold",
};

export const Radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

export const MAX_CONTENT_WIDTH = 640;

export const shadow = (color: string, elevation = 4) =>
	Platform.select({
		web: { boxShadow: `0 ${elevation}px ${elevation * 4}px ${color}1A` },
		default: {
			shadowColor: color,
			shadowOpacity: 0.08,
			shadowRadius: elevation * 3,
			shadowOffset: { width: 0, height: elevation },
			elevation,
		},
	}) as object;
