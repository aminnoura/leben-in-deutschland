import React from "react";
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { Brand } from "@/constants/theme";

// Mirrors the emblem in scripts/generate-brand-assets.js (same 1024 canvas, cropped to the splash viewBox).
const CX = 512;
const RING_R = 300;
const INNER_R = 272;
const STRIPE_H = (INNER_R * 2) / 3;
const TOP = CX - INNER_R;
const CHECK = "M392 522 L478 606 L644 432";

export function BrandMark({ size = 96 }: { size?: number }) {
	return (
		<Svg width={size} height={size} viewBox="196 196 632 632">
			<Defs>
				<ClipPath id="brandInner">
					<Circle cx={CX} cy={CX} r={INNER_R} />
				</ClipPath>
				<LinearGradient id="brandGloss" x1="0" y1="0" x2="0" y2="1">
					<Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
					<Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
				</LinearGradient>
			</Defs>
			<Circle cx={CX} cy={CX} r={RING_R} fill="#FFFFFF" />
			<G clipPath="url(#brandInner)">
				<Rect x={0} y={TOP} width={1024} height={STRIPE_H} fill={Brand.black} />
				<Rect x={0} y={TOP + STRIPE_H} width={1024} height={STRIPE_H} fill={Brand.red} />
				<Rect x={0} y={TOP + STRIPE_H * 2} width={1024} height={STRIPE_H} fill={Brand.gold} />
				<Rect x={0} y={TOP} width={1024} height={INNER_R * 2} fill="url(#brandGloss)" />
			</G>
			<Path
				d={CHECK}
				transform="translate(0 12)"
				stroke="#000"
				strokeOpacity={0.2}
				strokeWidth={70}
				strokeLinecap="round"
				strokeLinejoin="round"
				fill="none"
			/>
			<Path d={CHECK} stroke="#FFFFFF" strokeWidth={64} strokeLinecap="round" strokeLinejoin="round" fill="none" />
		</Svg>
	);
}
