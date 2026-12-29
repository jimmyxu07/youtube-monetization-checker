// Public video check. The page asks YouTube's public oEmbed endpoint from
// the visitor's browser. A channel page has no video embed, so it is not found.
// Verdict, evidence, and unread gaps stay on separate rows.

export type CheckStatus = "public" | "not_found" | "not_youtube" | "failed" | "empty_like";

export type PublicFacts = {
  title: string;
  author: string;
  authorUrl: string;
  thumbnail: string;
};

export type CheckResult = {
  status: CheckStatus;
  facts: PublicFacts | null;
};

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export function videoIdFromUrl(raw: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
    return VIDEO_ID.test(id) ? id : null;
  }
  if (host !== "youtube.com" && host !== "m.youtube.com" && host !== "music.youtube.com") {
    return null;
  }
  if (parsed.pathname === "/watch") {
    const id = parsed.searchParams.get("v") ?? "";
    return VIDEO_ID.test(id) ? id : null;
  }
  const parts = parsed.pathname.split("/").filter(Boolean);
  if ((parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live" || parts[0] === "v") && parts[1]) {
    return VIDEO_ID.test(parts[1]) ? parts[1] : null;
  }
  return null;
}

export function isYoutubeUrl(raw: string): boolean {
  try {
    const host = new URL(raw.trim()).hostname.replace(/^www\./, "").toLowerCase();
    return host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com" || host === "youtu.be";
  } catch {
    return false;
  }
}

export async function checkPublicVideo(raw: string): Promise<CheckResult> {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("empty");
  if (!isYoutubeUrl(trimmed)) return { status: "not_youtube", facts: null };
  const id = videoIdFromUrl(trimmed);
  if (!id) return { status: "not_found", facts: null };

  // Same-origin read of YouTube's own oEmbed host. The page never calls a
  // third-party embed proxy, and the Worker never answers /api/check or /api/oembed.
  let response: Response;
  try {
    response = await fetch(`/api/public-video?url=${encodeURIComponent(trimmed)}`, {
      headers: { accept: "application/json" },
    });
  } catch {
    return { status: "failed", facts: null };
  }
  if (response.status === 401 || response.status === 404) return { status: "not_found", facts: null };
  if (!response.ok) return { status: "failed", facts: null };

  const data = (await response.json()) as {
    status?: unknown;
    facts?: { title?: unknown; author_name?: unknown; author_url?: unknown; thumbnail_url?: unknown };
  };
  if (data.status === "not_youtube" || data.status === "not_found") {
    return { status: data.status, facts: null };
  }
  const facts = data.facts;
  if (!facts || typeof facts.title !== "string" || typeof facts.author_name !== "string") {
    return { status: "failed", facts: null };
  }
  return {
    status: "public",
    facts: {
      title: facts.title,
      author: facts.author_name,
      authorUrl: typeof facts.author_url === "string" ? facts.author_url : "",
      thumbnail: typeof facts.thumbnail_url === "string" ? facts.thumbnail_url : "",
    },
  };
}
