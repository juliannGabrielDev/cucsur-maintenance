// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Avoid crashing Metro's file watcher on the Docker PostgreSQL volume (root/UID 999, mode 0700).
const defaultBlockList = Array.isArray(config.resolver.blockList)
	? config.resolver.blockList
	: config.resolver.blockList
		? [config.resolver.blockList]
		: [];

config.resolver.blockList = [
	...defaultBlockList,
	/[\\/]apps[\\/]api[\\/]postgres([\\/]|$)/,
];

module.exports = withUniwindConfig(config, {
	// relative path to your global.css file (from previous step)
	cssEntryFile: './src/global.css',
	// (optional) path where we gonna auto-generate typings
	// defaults to project's root
	dtsFile: './src/uniwind-types.d.ts',
});
