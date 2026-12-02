// NativeWind compiles the Tailwind classes in className props (see src/global.css for the tokens).
const { getDefaultConfig } = require('expo/metro-config');
const { withNativewind } = require('nativewind/metro');

module.exports = withNativewind(getDefaultConfig(__dirname));
