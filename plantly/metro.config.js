// Adds Sentry's debug IDs to bundles so stack traces map back to source.
const { getSentryExpoConfig } = require("@sentry/react-native/metro");

module.exports = getSentryExpoConfig(__dirname);
