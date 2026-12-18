import { readJson, page } from "./lib/normalize.js";
export default page({ slug: "about-me", ...readJson("pages/about.json") });
