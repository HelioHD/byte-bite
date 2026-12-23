import { applyDraft } from "./reviewDraft";

export const REPO = { owner: "HelioHD", name: "byte-bite" };
export const REVIEWS_PATH = "src/data/reviews.json";
const API_BASE = process.env.REACT_APP_GITHUB_API || "https://api.github.com";
const COMMIT_AUTHOR = { name: "Hélio Delfino", email: "helhinho10@gmail.com" };

export class GitHubError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function describeFailure(status) {
  if (status === 401) return "Token inválido ou expirado. Gera outro no GitHub e troca aqui no app.";
  if (status === 403 || status === 404) {
    return "O token não tem permissão de escrita (Contents: Read and write) no repo byte-bite.";
  }
  if (status === 409 || status === 422) return "O repo mudou no meio do caminho.";
  return `O GitHub respondeu ${status}.`;
}

function createClient(token, fetchImpl) {
  const repoUrl = `${API_BASE}/repos/${REPO.owner}/${REPO.name}`;

  return async function request(path, { method = "GET", body, accept = "application/vnd.github+json" } = {}) {
    let response;
    try {
      response = await fetchImpl(`${repoUrl}${path}`, {
        method,
        cache: "no-store",
        headers: {
          Accept: accept,
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new GitHubError("Sem conexão com o GitHub. O rascunho fica salvo, tenta de novo depois.", 0);
    }
    if (!response.ok) throw new GitHubError(describeFailure(response.status), response.status);
    return accept.endsWith("raw+json") ? response.text() : response.json();
  };
}

export async function checkToken(token, fetchImpl = fetch) {
  const request = createClient(token, fetchImpl);
  const repo = await request("");
  return repo.default_branch;
}

function photoFileName(id, now) {
  return `${id}-${now.getTime().toString(36)}.jpg`;
}

async function commitOnce(request, draft, now) {
  const repo = await request("");
  const branch = repo.default_branch;
  const ref = await request(`/git/ref/heads/${branch}`);
  const parentSha = ref.object.sha;
  const parent = await request(`/git/commits/${parentSha}`);
  const currentJson = await request(`/contents/${REVIEWS_PATH}?ref=${parentSha}`, {
    accept: "application/vnd.github.raw+json",
  });

  const photoPathFor = (id) => (draft.photo ? `/images/restaurants/${photoFileName(id, now)}` : null);
  const { reviews, entry } = applyDraft(JSON.parse(currentJson), draft, { photoPathFor });

  const files = [];
  if (draft.photo) {
    const photoBlob = await request("/git/blobs", {
      method: "POST",
      body: { content: draft.photo.base64, encoding: "base64" },
    });
    files.push({ path: `public${entry.imageUrl}`, sha: photoBlob.sha });
  }
  const jsonBlob = await request("/git/blobs", {
    method: "POST",
    body: { content: `${JSON.stringify(reviews, null, 2)}\n`, encoding: "utf-8" },
  });
  files.push({ path: REVIEWS_PATH, sha: jsonBlob.sha });

  const tree = await request("/git/trees", {
    method: "POST",
    body: {
      base_tree: parent.tree.sha,
      tree: files.map((file) => ({ path: file.path, mode: "100644", type: "blob", sha: file.sha })),
    },
  });

  const verb = draft.isEdit ? "edita review de" : draft.sourceId ? "avalia" : "adiciona review de";
  const commit = await request("/git/commits", {
    method: "POST",
    body: {
      message: `feat: ${verb} ${entry.name}\n\nPublicado pelo app Byte & Bite.`,
      tree: tree.sha,
      parents: [parentSha],
      author: { ...COMMIT_AUTHOR, date: now.toISOString() },
    },
  });

  await request(`/git/refs/heads/${branch}`, {
    method: "PATCH",
    body: { sha: commit.sha, force: false },
  });

  return { entry, reviews, commitUrl: commit.html_url };
}

// One retry covers the case where something else pushed between reading the branch and moving it.
export async function publishDraft(token, draft, { fetchImpl = fetch, now = new Date() } = {}) {
  const request = createClient(token, fetchImpl);
  try {
    return await commitOnce(request, draft, now);
  } catch (error) {
    if (error instanceof GitHubError && error.status === 422) {
      return commitOnce(request, draft, now);
    }
    throw error;
  }
}
