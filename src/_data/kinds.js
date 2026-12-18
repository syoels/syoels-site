import { readJson, projects, slugify } from "./lib/normalize.js";
// Discipline filters: the list and its order come from content/site.json, counts from the projects.
const all = projects();
export default (readJson("site.json").kinds || [])
  .map((label) => ({ label, slug: slugify(label), count: all.filter((p) => p.kinds.some((k) => k.label === label)).length }))
  .filter((k) => k.count > 0);
