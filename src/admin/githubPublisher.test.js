import { publishDraft, REVIEWS_PATH } from "./githubPublisher";
import { draftFromReview, emptyDraft } from "./reviewDraft";

const BRANCH = "mainhttps/github.com/HelioHD/HelioHD";
const REPO_URL = "https://api.github.com/repos/HelioHD/byte-bite";

function fakeGitHub({ reviews, raceOnce = false, status = null }) {
  const calls = [];
  const blobs = {};
  let head = "commit-0";
  let raced = !raceOnce;

  async function handle(method, path, body) {
    if (status) return [status, {}];
    if (method === "GET" && path === "") return [200, { default_branch: BRANCH }];
    if (method === "GET" && path === `/git/ref/heads/${BRANCH}`) return [200, { object: { sha: head } }];
    if (method === "GET" && path.startsWith("/git/commits/")) return [200, { tree: { sha: `tree-of-${head}` } }];
    if (method === "GET" && path.startsWith(`/contents/${REVIEWS_PATH}?ref=`)) {
      return [200, JSON.stringify(reviews, null, 2)];
    }
    if (method === "POST" && path === "/git/blobs") {
      const sha = `blob-${Object.keys(blobs).length}`;
      blobs[sha] = body;
      return [201, { sha }];
    }
    if (method === "POST" && path === "/git/trees") return [201, { sha: "tree-new" }];
    if (method === "POST" && path === "/git/commits") return [201, { sha: "commit-new", html_url: "https://github.com/c" }];
    if (method === "PATCH" && path === `/git/refs/heads/${BRANCH}`) {
      if (!raced) {
        raced = true;
        head = "commit-other";
        return [422, {}];
      }
      return [200, {}];
    }
    return [500, {}];
  }

  async function fetchImpl(url, options) {
    const path = url.slice(REPO_URL.length);
    const body = options.body ? JSON.parse(options.body) : undefined;
    calls.push({ method: options.method, path, body, headers: options.headers });
    const [code, payload] = await handle(options.method, path, body);
    return {
      ok: code < 300,
      status: code,
      json: async () => payload,
      text: async () => payload,
    };
  }

  return { fetchImpl, calls, blobs };
}

const draft = {
  ...emptyDraft(),
  name: "Café Novo",
  category: "Cafeteria",
  neighborhood: "Asa Sul",
  rating: 4,
  review: "Bom.",
  coordinates: { lat: -15.8, lng: -47.9 },
  photo: { base64: "/9j/AAAA", dataUrl: "data:image/jpeg;base64,/9j/AAAA" },
};
const now = new Date("2026-12-21T12:00:00Z");

test("publishes photo and reviews.json in a single commit on the default branch", async () => {
  const github = fakeGitHub({ reviews: [{ id: "old", name: "Old", status: "visited" }] });
  const result = await publishDraft("tok", draft, { fetchImpl: github.fetchImpl, now });

  expect(result.entry.imageUrl).toBe(`/images/restaurants/cafe-novo-${now.getTime().toString(36)}.jpg`);
  expect(result.commitUrl).toBe("https://github.com/c");

  const tree = github.calls.find((call) => call.path === "/git/trees").body;
  expect(tree.base_tree).toBe("tree-of-commit-0");
  expect(tree.tree.map((item) => item.path)).toEqual([`public${result.entry.imageUrl}`, REVIEWS_PATH]);

  expect(github.blobs["blob-0"]).toEqual({ content: "/9j/AAAA", encoding: "base64" });
  const written = github.blobs["blob-1"];
  expect(written.encoding).toBe("utf-8");
  expect(written.content.endsWith("\n")).toBe(true);
  expect(JSON.parse(written.content).map((item) => item.id)).toEqual(["old", "cafe-novo"]);

  const commit = github.calls.find((call) => call.path === "/git/commits").body;
  expect(commit.parents).toEqual(["commit-0"]);
  expect(commit.message).toMatch(/^feat: adiciona review de Café Novo/);
  expect(commit.author.email).toBe("helhinho10@gmail.com");

  const move = github.calls.find((call) => call.method === "PATCH").body;
  expect(move).toEqual({ sha: "commit-new", force: false });
  expect(github.calls.every((call) => call.headers.Authorization === "Bearer tok")).toBe(true);
});

test("retries from the new head when the branch moved", async () => {
  const github = fakeGitHub({ reviews: [], raceOnce: true });
  await publishDraft("tok", draft, { fetchImpl: github.fetchImpl, now });
  const parents = github.calls.filter((call) => call.path === "/git/commits").map((call) => call.body.parents[0]);
  expect(parents).toEqual(["commit-0", "commit-other"]);
});

test("explains a token without write access", async () => {
  const github = fakeGitHub({ reviews: [], status: 403 });
  await expect(publishDraft("tok", draft, { fetchImpl: github.fetchImpl, now })).rejects.toThrow(
    "Contents: Read and write"
  );
});

test("reports a network failure without losing the draft", async () => {
  const fetchImpl = () => Promise.reject(new TypeError("Failed to fetch"));
  await expect(publishDraft("tok", draft, { fetchImpl, now })).rejects.toThrow("rascunho fica salvo");
});

test("an edit without a new photo commits only reviews.json", async () => {
  const published = { ...draft, id: "cafe-novo", status: "visited", imageUrl: "/a.jpg", mapLogoUrl: "/a.jpg" };
  const github = fakeGitHub({ reviews: [published] });
  const edit = { ...draftFromReview(published), closed: true };
  await publishDraft("tok", edit, { fetchImpl: github.fetchImpl, now });

  const tree = github.calls.find((call) => call.path === "/git/trees").body;
  expect(tree.tree.map((item) => item.path)).toEqual([REVIEWS_PATH]);
  expect(JSON.parse(github.blobs["blob-0"].content)[0].closed).toBe(true);
  const commit = github.calls.find((call) => call.path === "/git/commits").body;
  expect(commit.message).toMatch(/^feat: edita review de Café Novo/);
});
