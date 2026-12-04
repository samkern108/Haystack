import type { Creator, Video } from "../state/types";

function normalizeSearchText(text: string): string {
  return text.normalize("NFKD").toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function searchCatalog(creators: Creator[], query: string) {
  const phrase = normalizeSearchText(query);
  if (!phrase) return { creators: [], videos: [] };

  const terms = phrase.split(" ");
  function rank(text: string): number {
    if (text === phrase) return 0;
    if (text.startsWith(phrase + " ")) return 1;
    if (` ${text} `.includes(` ${phrase} `)) return 2;
    if (text.startsWith(phrase)) return 3;

    const words = text.split(" ");
    if (terms.every((term) => words.includes(term))) return 4;
    if (terms.every((term) => words.some((word) => word.startsWith(term)))) return 5;
    return terms.every((term) => text.includes(term)) ? 6 : Infinity;
  }

  const creatorMatches: { creator: Creator; score: number }[] = [];
  const videoMatches: { creator: Creator; video: Video; score: number }[] = [];

  for (const creator of creators) {
    const name = normalizeSearchText(creator.name);
    const handle = normalizeSearchText(creator.handle);
    const creatorScore = Math.min(rank(name), rank(handle));
    if (Number.isFinite(creatorScore)) creatorMatches.push({ creator, score: creatorScore });

    for (const video of Object.values(creator.videos)) {
      const title = normalizeSearchText(video.title ?? "");
      const titleScore = rank(title);
      // Creator context can match a video, but title matches always rank first.
      const score = Number.isFinite(titleScore) ? titleScore : 7 + Math.min(creatorScore, rank(`${title} ${name} ${handle}`));
      if (Number.isFinite(score)) videoMatches.push({ creator, video, score });
    }
  }

  return {
    creators: creatorMatches
      .sort((a, b) => a.score - b.score || a.creator.name.localeCompare(b.creator.name))
      .map(({ creator }) => creator),
    videos: videoMatches
      .sort((a, b) => a.score - b.score || (a.video.title ?? "").localeCompare(b.video.title ?? "")),
  };
}
