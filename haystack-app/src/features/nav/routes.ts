export const AppRoutes = {
  COLLECTIONS: "/collections",
  COMMUNITIES: "/communities",
  COMMUNITY: "/communities/:communityId",
  TAGS: "/tags",
  TAG: "/tags/view",
  HOME: "/",
  CREATORS: "/creators",
  CREATOR: "/creators/:creatorId",
  CREATOR_EXPLORE: "/creators/:creatorId/explore",
  ABOUT: "/about",
  VIDEO: "/v/:videoId/c/:creatorId",
  SUBMIT_A_CREATOR: "/submitacreator",
  PROFILE: "/profile",
  USER_PROFILE: "/profile/:userId",
  SEARCH: "/search",

  tag: (name: string) => `/tags/view?tag=${encodeURIComponent(name)}`,
  community: (id: string) => `/communities/${encodeURIComponent(id)}`,
  video: (videoId: string, creatorId: string) => `/v/${videoId}/c/${creatorId}`,
  profile: (userId: string) => `/profile/${encodeURIComponent(userId)}`,
  creator: (creatorId: string) => `/creators/${encodeURIComponent(creatorId)}`,
  creatorExplore: (creatorId: string) => `/creators/${encodeURIComponent(creatorId)}/explore`,
} as const;

export function getProfilePathFromSearch(text: string, origin: string): string | undefined {
  const input = text.trim();
  if (!input.startsWith("/profile/") && !/^https?:\/\//i.test(input)) return;

  try {
    const url = new URL(input, origin);
    if (url.origin !== origin) return;

    const userId = /^\/profile\/([\w-]+)\/?$/.exec(url.pathname)?.[1];
    return userId ? AppRoutes.profile(userId) : undefined;
  } catch {
    return undefined;
  }
}
