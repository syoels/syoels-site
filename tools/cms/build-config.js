// Expands YAML anchors in tools/cms/config.src.yml into src/admin/config.yml
// (the CMS gets a plain config; the source keeps shared field definitions in one place).
import { readFileSync, writeFileSync } from "node:fs";
import { load, dump } from "js-yaml";
const src = load(readFileSync(new URL("./config.src.yml", import.meta.url), "utf8"));
delete src._defs;
const header = "# GENERATED from tools/cms/config.src.yml by `npm run cms:config` - edit the source, not this file.\n";
writeFileSync(new URL("../../src/admin/config.yml", import.meta.url), header + dump(src, { noRefs: true, lineWidth: 140 }));
console.log("wrote src/admin/config.yml");
