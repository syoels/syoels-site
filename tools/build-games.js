// Builds every game in games/ (git submodules) and puts it in _site/play/<name>/, after the Eleventy build.
//   npm run build:games      (CI runs it on every deploy)
// Update a game to its latest version:  git submodule update --remote games/<name>  then commit + push.
import { execSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: "inherit" });
const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const games = join(root, "games");
if (!existsSync(games)) process.exit(0);
for (const name of readdirSync(games)) {
  const dir = join(games, name);
  if (!existsSync(join(dir, "package.json"))) {
    console.warn(`[games] ${name}: empty - run "git submodule update --init" first`);
    continue;
  }
  console.log(`[games] building ${name}`);
  run(existsSync(join(dir, "node_modules")) ? "npm install --no-audit --no-fund" : "npm ci --no-audit --no-fund", dir);
  run("npm run build", dir);              // the game's own build (relative base path, so it works under /play/<name>/)
  const out = join(root, "_site", "play", name);
  rmSync(out, { recursive: true, force: true });
  cpSync(join(dir, "dist"), out, { recursive: true });
  console.log(`[games] ${name} -> _site/play/${name}/`);
}
