export const similarityReasons = [
  { id: "collaborates", label: "Collaborates With", emoji: "🤝" },
  { id: "side-channel", label: "Side Channel", emoji: "🥸" },
  { id: "similar-content", label: "Similar Content", emoji: "📺" },
  { id: "similar-vibe", label: "Similar Vibe", emoji: "✨" },
] as const;

export type SimilarityReason = typeof similarityReasons[number]["id"];
