// Cross-platform `OFFLINE=1 eleventy`: builds _site with relative URLs so it opens from disk.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const cmd = fileURLToPath(new URL("../node_modules/@11ty/eleventy/cmd.cjs", import.meta.url));
const r = spawnSync(process.execPath, [cmd, ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, OFFLINE: "1" } });
process.exit(r.status ?? 1);
