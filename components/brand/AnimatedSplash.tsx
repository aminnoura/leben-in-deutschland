import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
	Easing,
	runOnJS,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";
import { Brand, Fonts } from "@/constants/theme";
import { BrandMark } from "./BrandMark";

// Must match the expo-splash-screen plugin's imageWidth in app.json so the hand-off is seamless.
const MARK_SIZE = 160;
// The intro takes about 2 s; this is the longest the splash may stay once the app is ready.
const MAX_INTRO_MS = 3000;

type AnimatedSplashProps = {
	/** Fonts and persisted data are loaded — the intro may play. */
	ready: boolean;
	tagline: string;
	onFinish: () => void;
};

/**
 * Takes over from the native splash (identical first frame), plays a short brand intro,
 * then zooms the emblem and fades out to reveal the app underneath.
 */
export function AnimatedSplash({ ready, tagline, onFinish }: AnimatedSplashProps) {
	const reduceMotion = useReducedMotion();
	const [laidOut, setLaidOut] = useState(false);

	const markY = useSharedValue(0);
	const markScale = useSharedValue(1);
	const textIn = useSharedValue(0);
	const barIn = useSharedValue(0);
	const exit = useSharedValue(0);

	useEffect(() => {
		if (laidOut) SplashScreen.hideAsync().catch(() => {});
	}, [laidOut]);

	useEffect(() => {
		if (!ready || !laidOut) return;
		const done = (finished?: boolean) => {
			"worklet";
			if (finished) runOnJS(onFinish)();
		};
		// On a busy device animation frames can lag far behind; never keep the app hidden past this.
		const fallback = setTimeout(onFinish, MAX_INTRO_MS);

		if (reduceMotion) {
			exit.value = withDelay(300, withTiming(1, { duration: 250 }, done));
			return () => clearTimeout(fallback);
		}

		const ease = Easing.bezier(0.22, 1, 0.36, 1);
		markScale.value = withSequence(
			withTiming(0.92, { duration: 160, easing: Easing.out(Easing.quad) }),
			withSpring(1, { damping: 9, stiffness: 180 }),
		);
		markY.value = withDelay(120, withSpring(-56, { damping: 14, stiffness: 120 }));
		textIn.value = withDelay(300, withTiming(1, { duration: 520, easing: ease }));
		barIn.value = withDelay(480, withTiming(1, { duration: 620, easing: ease }));
		exit.value = withDelay(1500, withTiming(1, { duration: 480, easing: Easing.in(Easing.cubic) }, done));
		return () => clearTimeout(fallback);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ready, laidOut, reduceMotion]);

	const containerStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value }));
	const markStyle = useAnimatedStyle(() => ({
		transform: [
			{ translateY: markY.value * (1 - exit.value) },
			{ scale: markScale.value * (1 + exit.value * 5) },
		],
	}));
	const textStyle = useAnimatedStyle(() => ({
		opacity: textIn.value * (1 - exit.value * 2),
		transform: [{ translateY: 18 * (1 - textIn.value) }],
	}));
	const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: barIn.value }], opacity: 1 - exit.value * 2 }));

	return (
		<Animated.View
			style={[StyleSheet.absoluteFill, styles.root, containerStyle]}
			onLayout={() => setLaidOut(true)}
			pointerEvents="none"
		>
			<Animated.View style={markStyle}>
				<BrandMark size={MARK_SIZE} />
			</Animated.View>
			<View style={styles.textWrap}>
				<Animated.Text style={[styles.title, textStyle]}>Leben in Deutschland</Animated.Text>
				<Animated.Text style={[styles.tagline, textStyle]}>{tagline}</Animated.Text>
				<Animated.View style={[styles.bar, barStyle]}>
					<View style={[styles.stripe, { backgroundColor: Brand.black }]} />
					<View style={[styles.stripe, { backgroundColor: Brand.red }]} />
					<View style={[styles.stripe, { backgroundColor: Brand.gold }]} />
				</Animated.View>
			</View>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	root: { backgroundColor: Brand.navy, alignItems: "center", justifyContent: "center", zIndex: 100 },
	textWrap: {
		position: "absolute",
		top: "50%",
		marginTop: MARK_SIZE / 2 - 24,
		alignItems: "center",
		width: "100%",
	},
	title: { fontFamily: Fonts.extrabold, fontSize: 26, letterSpacing: -0.5, color: "#FFFFFF" },
	tagline: { fontFamily: Fonts.medium, fontSize: 14, color: "rgba(255,255,255,0.7)", marginTop: 6 },
	bar: {
		flexDirection: "row",
		width: 96,
		height: 6,
		borderRadius: 3,
		borderWidth: 1,
		borderColor: "rgba(255,255,255,0.35)",
		overflow: "hidden",
		marginTop: 18,
	},
	stripe: { flex: 1 },
});
