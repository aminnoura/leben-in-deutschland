import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";

type Segment = { value: number; color: string };

/** Horizontal bar; pass several segments for a stacked bar. Values are fractions of 1. */
export function ProgressBar({ segments, height = 8 }: { segments: Segment[]; height?: number }) {
	const { colors } = useTheme();
	return (
		<View style={[styles.track, { height, backgroundColor: colors.surfaceAlt }]}>
			{segments.map((s, i) => (
				<BarSegment key={i} value={s.value} color={s.color} />
			))}
		</View>
	);
}

function BarSegment({ value, color }: Segment) {
	const width = useSharedValue(0);
	useEffect(() => {
		width.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 600 });
	}, [value, width]);
	const style = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
	return <Animated.View style={[styles.segment, { backgroundColor: color }, style]} />;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function ProgressRing({
	value,
	size = 120,
	stroke = 12,
	color,
	children,
}: {
	value: number;
	size?: number;
	stroke?: number;
	color: string;
	children?: React.ReactNode;
}) {
	const { colors } = useTheme();
	const r = (size - stroke) / 2;
	const circumference = 2 * Math.PI * r;
	const progress = useSharedValue(0);

	useEffect(() => {
		progress.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 900 });
	}, [value, progress]);

	const animatedProps = useAnimatedProps(() => ({
		strokeDashoffset: circumference * (1 - progress.value),
	}));

	return (
		<View style={{ width: size, height: size }}>
			<Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
				<Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceAlt} strokeWidth={stroke} fill="none" />
				<AnimatedCircle
					cx={size / 2}
					cy={size / 2}
					r={r}
					stroke={color}
					strokeWidth={stroke}
					strokeLinecap="round"
					strokeDasharray={`${circumference} ${circumference}`}
					animatedProps={animatedProps}
					fill="none"
				/>
			</Svg>
			<View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View>
		</View>
	);
}

const styles = StyleSheet.create({
	track: { flexDirection: "row", borderRadius: Radius.pill, overflow: "hidden", width: "100%" },
	segment: { height: "100%" },
	center: { alignItems: "center", justifyContent: "center" },
});
