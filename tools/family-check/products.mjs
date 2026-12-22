// The apps made from Draft Desk (tools/product-app), and how to build and test each one here.
// `scene` gives tools/label-review/draft-desk/scene.js the product's own tool codes and storage name.
// `without` lists the scenes a product has no tools for (R, V4: sentence corrections, C: the
// Socratic Tutor, P3: a redirect). The Working review (W) uses Draft Desk's own fictional backup.
const drafts = ["W", "C"];

export const products = [
  {
    id: "draft-desk", name: "Draft Desk", web: "docs", without: [],
  },
  {
    id: "writing-doctor", name: "Writing Doctor", web: "dist", repo: "writing-doctor",
    // sync.py only builds the pinned commit. This copy is thrown away, so it is pinned here.
    pin: { file: "product.json", set: (json, commit) => ({ ...json, commit }) },
    setup: [["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"]],
    build: (upstream) => ["python", "sync.py", upstream],
    tests: [["node", "test.cjs"], ["node", "test-desk.cjs"], ["node", "test-desk.cjs", "--desktop"]],
    scene: { first: "WT3", level: "work" }, without: drafts,
  },
  {
    id: "sports-reporter", name: "Sports Reporter", web: "docs", repo: "sports-reporter-tools",
    build: (upstream) => ["python", "scripts/build_app.py", upstream, "--any-commit"],
    tests: [["python", "scripts/build_site.py", "--check"], ["node", "scripts/test_app.mjs"]],
    scene: { store: "sportsReporter.v1", level: "student", first: "SR1", later: "SR2", whole: "SR2" }, without: [...drafts, "R", "V4", "P3"],
  },
];

// Whole pages rather than app screens: [name, address inside the product's website].
export const pages = {
  P1: ["How to use AI page", "draft-desk/how-to-use-ai.html"],
  P2: ["Guide", "draft-desk/guide.html"],
  P3: ["Introduction page", "draft-desk/index.html"],
};
