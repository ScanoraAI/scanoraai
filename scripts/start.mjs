import { existsSync } from "node:fs";
import { execSync } from "node:child_process";

const serverBundle = "dist/server.bundle.mjs";

if (!existsSync(serverBundle)) {
	console.log(`[start] ${serverBundle} is missing; running production build...`);
	execSync("npm run build", { stdio: "inherit", env: process.env });
}

console.log(`[start] Starting ${serverBundle}`);
await import(`../${serverBundle}`);
