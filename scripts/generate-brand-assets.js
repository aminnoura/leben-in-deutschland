/**
 * Generates every app icon / splash / favicon PNG from a single SVG source.
 *
 *   node scripts/generate-brand-assets.js
 *
 * The emblem geometry here is mirrored in components/brand/BrandMark.tsx — keep them in sync.
 */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { Resvg } = require("@resvg/resvg-js");

const OUT = path.join(__dirname, "..", "assets", "images");

const BRAND = {
	navyTop: "#2B3C9E",
	navyBottom: "#0E1440",
	splash: "#10163F",
	black: "#1B1B1F",
	red: "#E3242B",
	gold: "#FFC400",
};

// Emblem: a tricolor seal with a check mark, centred at (512, 512) in a 1024 canvas.
const CX = 512;
const RING_R = 300;
const INNER_R = 272;
const STRIPE_H = (INNER_R * 2) / 3;
const CHECK = "M392 522 L478 606 L644 432";

const defs = `
	<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
		<stop offset="0" stop-color="${BRAND.navyTop}"/>
		<stop offset="1" stop-color="${BRAND.navyBottom}"/>
	</linearGradient>
	<radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
		<stop offset="0.55" stop-color="#FFFFFF" stop-opacity="0.16"/>
		<stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
	</radialGradient>
	<radialGradient id="sheen" cx="0.25" cy="0.1" r="0.9">
		<stop offset="0" stop-color="#FFFFFF" stop-opacity="0.18"/>
		<stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
	</radialGradient>
	<linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FFFFFF" stop-opacity="0.22"/>
		<stop offset="0.5" stop-color="#FFFFFF" stop-opacity="0"/>
	</linearGradient>
	<clipPath id="inner"><circle cx="${CX}" cy="${CX}" r="${INNER_R}"/></clipPath>
	<filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
		<feGaussianBlur stdDeviation="10"/>
	</filter>
	<filter id="drop" x="-30%" y="-30%" width="160%" height="160%">
		<feGaussianBlur stdDeviation="22"/>
	</filter>`;

const emblem = ({ glow = true, drop = true } = {}) => {
	const top = CX - INNER_R;
	return `
	${glow ? `<circle cx="${CX}" cy="${CX}" r="420" fill="url(#glow)"/>` : ""}
	${drop ? `<circle cx="${CX}" cy="${CX + 18}" r="${RING_R}" fill="#000" opacity="0.35" filter="url(#drop)"/>` : ""}
	<circle cx="${CX}" cy="${CX}" r="${RING_R}" fill="#FFFFFF"/>
	<g clip-path="url(#inner)">
		<rect x="0" y="${top}" width="1024" height="${STRIPE_H}" fill="${BRAND.black}"/>
		<rect x="0" y="${top + STRIPE_H}" width="1024" height="${STRIPE_H}" fill="${BRAND.red}"/>
		<rect x="0" y="${top + STRIPE_H * 2}" width="1024" height="${STRIPE_H}" fill="${BRAND.gold}"/>
		<rect x="0" y="${top}" width="1024" height="${INNER_R * 2}" fill="url(#gloss)"/>
	</g>
	<path d="${CHECK}" transform="translate(0 12)" stroke="#000" stroke-opacity="0.35" stroke-width="64" stroke-linecap="round" stroke-linejoin="round" fill="none" filter="url(#shadow)"/>
	<path d="${CHECK}" stroke="#FFFFFF" stroke-width="64" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
};

const svg = (body, viewBox = "0 0 1024 1024") =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><defs>${defs}</defs>${body}</svg>`;

const background = `<rect width="1024" height="1024" fill="url(#bg)"/><rect width="1024" height="1024" fill="url(#sheen)"/>`;

// Scale an emblem about the centre so it fits inside Android's adaptive-icon safe zone.
const scaled = (s, body) => `<g transform="translate(${CX} ${CX}) scale(${s}) translate(${-CX} ${-CX})">${body}</g>`;

const monochrome = scaled(
	0.82,
	`<circle cx="${CX}" cy="${CX}" r="${RING_R}" fill="none" stroke="#FFFFFF" stroke-width="40"/>
	<path d="${CHECK}" stroke="#FFFFFF" stroke-width="72" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
);

const render = (source, size) =>
	new Resvg(source, { fitTo: { mode: "width", value: size }, background: "rgba(0,0,0,0)" }).render();

// iOS rejects icons with an alpha channel, so the main icon is re-encoded as opaque RGB.
const crcTable = new Uint32Array(256).map((_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});
const crc32 = (buf) => {
	let c = 0xffffffff;
	for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
	const len = Buffer.alloc(4);
	len.writeUInt32BE(data.length);
	const td = Buffer.concat([Buffer.from(type), data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(td));
	return Buffer.concat([len, td, crc]);
};
const opaquePng = (image) => {
	const { width, height, pixels } = image;
	const raw = Buffer.alloc((width * 3 + 1) * height);
	for (let y = 0; y < height; y++) {
		raw[y * (width * 3 + 1)] = 0;
		for (let x = 0; x < width; x++) {
			const s = (y * width + x) * 4;
			const d = y * (width * 3 + 1) + 1 + x * 3;
			raw[d] = pixels[s];
			raw[d + 1] = pixels[s + 1];
			raw[d + 2] = pixels[s + 2];
		}
	}
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(width, 0);
	ihdr.writeUInt32BE(height, 4);
	ihdr.set([8, 2, 0, 0, 0], 8);
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk("IHDR", ihdr),
		chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
		chunk("IEND", Buffer.alloc(0)),
	]);
};

const write = (name, buf) => {
	fs.writeFileSync(path.join(OUT, name), buf);
	console.log("wrote", path.join("assets/images", name));
};

const rounded = (body) =>
	svg(`<clipPath id="squircle"><rect width="1024" height="1024" rx="230"/></clipPath><g clip-path="url(#squircle)">${body}</g>`);

write("icon.png", opaquePng(render(svg(background + scaled(1.12, emblem())), 1024)));
write("adaptive-icon.png", render(svg(scaled(0.84, emblem({ glow: false }))), 1024).asPng());
write("adaptive-icon-background.png", render(svg(background), 1024).asPng());
write("adaptive-icon-monochrome.png", render(svg(monochrome), 1024).asPng());
write("splash-icon.png", render(svg(emblem({ glow: false, drop: false }), "196 196 632 632"), 1024).asPng());
write("favicon.png", render(rounded(background + scaled(1.12, emblem({ glow: false }))), 256).asPng());
fs.writeFileSync(path.join(OUT, "brand.svg"), svg(background + emblem()));
console.log("wrote assets/images/brand.svg");
