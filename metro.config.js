const fs = require("fs");
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Five question photos can't be redistributed, so the repo holds placeholders (see NOTICE.md).
// If private-images/<number>.png exists, it is bundled instead of the placeholder.
const PLACEHOLDERS = path.join(__dirname, "assets", "images", "app");
const PRIVATE_IMAGES = path.join(__dirname, "private-images");

const usePrivateImage = (file) => {
	if (path.dirname(file) !== PLACEHOLDERS) return file;
	const replacement = path.join(PRIVATE_IMAGES, path.basename(file));
	return fs.existsSync(replacement) ? replacement : file;
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
	const result = context.resolveRequest(context, moduleName, platform);
	if (result.type !== "assetFiles") return result;
	return { ...result, filePaths: result.filePaths.map(usePrivateImage) };
};

module.exports = config;
