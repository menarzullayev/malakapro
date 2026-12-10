// Test-only preload for the e2e server (api/test/_harness.mjs): SIGTERM ends the process through process.exit,
// so NODE_V8_COVERAGE writes its data. Production never loads this file.
process.on("SIGTERM", () => process.exit(0));
