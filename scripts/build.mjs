// Production build for the ScanoraAI SSR app.
//
// This app is NOT a plain Vite SPA — it ships a custom Express server
// (src/server/entry.ts) that renders React on the server and serves the
// client assets. A production deploy therefore needs TWO Vite builds:
//
//   1. Client build  -> dist/client/*            (`vite build`)
//   2. Server bundle -> dist/server.bundle.mjs   (`vite build --ssr ...`)
//
// `package.json` "main"/"start" point at dist/server.bundle.mjs, so the
// server bundle MUST exist after `npm run build`. Running only `vite build`
// (client-only) is what caused the GoDaddy deploy error:
//   Error: Cannot find module '/app/dist/server.bundle.mjs'
import { execSync } from "node:child_process";
import { rmSync, chmodSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";

// Prepend node_modules/.bin so vite binary is found on all OS platforms.
const binDir = path.resolve("node_modules/.bin");
if (!process.env.PATH?.includes(binDir)) {
  process.env.PATH = `${binDir}${path.delimiter}${process.env.PATH || ""}`;
}

// React's production JSX runtime + smaller, faster build output.
process.env.NODE_ENV = "production";
// The SSR build AST-parses large provider deps; bump the heap so the build
// doesn't OOM on memory-constrained CI / hosting build containers.
process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, "--max-old-space-size=4096"]
	.filter(Boolean)
	.join(" ");

const run = (cmd) => execSync(cmd, { stdio: "inherit", env: process.env, shell: true });

// We install with `ignore-scripts=true` (see .npmrc) because the hosting
// sandbox denies the child-process spawn in esbuild's postinstall. That
// script normally also guarantees the binary's execute bit, so restore it
// ourselves before Vite (which drives esbuild) needs to spawn it. Best-effort.
function ensureEsbuildExecutable() {
	const candidates = ["node_modules/esbuild/bin/esbuild"];
	const platformDir = "node_modules/@esbuild";
	if (existsSync(platformDir)) {
		for (const pkg of readdirSync(platformDir)) {
			candidates.push(`${platformDir}/${pkg}/bin/esbuild`);
		}
	}
	for (const bin of candidates) {
		try {
			if (existsSync(bin)) {
				chmodSync(bin, 0o755);
				console.log(`[build] Ensured executable: ${bin}`);
			}
		} catch (err) {
			console.warn(`[build] Could not chmod ${bin}: ${err.message}`);
		}
	}
}

console.log("[build] Cleaning previous dist/ output...");
rmSync("dist", { recursive: true, force: true });

ensureEsbuildExecutable();

console.log("[build] Building client bundle -> dist/client ...");
run("vite build");

console.log("[build] Building server bundle -> dist/server.bundle.mjs ...");
run("vite build --ssr src/server/entry.ts");

console.log("[build] Build complete. Entry point: dist/server.bundle.mjs");
