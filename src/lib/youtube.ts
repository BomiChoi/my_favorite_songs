// Extracts the 11-character video id from common YouTube URL shapes
// (watch, youtu.be, embed, shorts). Returns null for anything else.
export function getYoutubeVideoId(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\.|^m\./, "");

  if (host === "youtu.be") {
    return parsed.pathname.slice(1) || null;
  }

  if (host === "youtube.com") {
    if (parsed.pathname === "/watch") {
      return parsed.searchParams.get("v");
    }
    if (parsed.pathname.startsWith("/embed/")) {
      return parsed.pathname.slice("/embed/".length) || null;
    }
    if (parsed.pathname.startsWith("/shorts/")) {
      return parsed.pathname.slice("/shorts/".length) || null;
    }
  }

  return null;
}

export function isYoutubeUrl(url: string): boolean {
  return getYoutubeVideoId(url) !== null;
}
