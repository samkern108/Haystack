import { matchesIncludedTags, matchesTagFilter, type TagOperator } from "./tagfilterlogic";
import { hasTag } from "./taghelpers";
import type { AppState, CreatorState, VideoFilterState, VideoState, VideoTagState } from "../state/state";
import { AllCreators, type Creator, type Video } from "../state/types";
import { MAX_VIDEO_FILTER_TIME } from "../features/filtering/constants";

export function getVideoById(creatorId: string, videoId: string): Video {
  return AllCreators[creatorId]?.videos?.[videoId];
}

export const releaseAgeUnitMinutes = {
  s: 1 / 60,
  min: 1,
  h: 60,
  d: 24 * 60,
  w: 7 * 24 * 60,
  mo: (365 / 12) * 24 * 60,
  y: 365 * 24 * 60,
} as const;

function getReleaseAgeMinutes(date: string | undefined): number | undefined {
  const match = date?.trim().match(/^(\d+)\s*(s|min|h|d|w|mo|y)\s+ago$/i);
  if (!match) return undefined;
  return Number(match[1]) * releaseAgeUnitMinutes[match[2].toLowerCase() as keyof typeof releaseAgeUnitMinutes];
}

function matchesReleaseAge(date: string, filter: VideoFilterState["releaseAge"]): boolean {
  if (!filter) return true;
  const age = getReleaseAgeMinutes(date);
  if (age === undefined) return false;
  return filter.direction === "older" ? age >= filter.minutes : age < filter.minutes;
}

export function sortVideosByReleaseDate(videoIds: [creatorId: string, videoId: string][]): typeof videoIds {
  return videoIds
    .map((id) => {
      const date = getVideoById(...id)?.release_date;
      const age = getReleaseAgeMinutes(date) ?? Number.MAX_VALUE;
      return { id, age };
    })
    .sort((a, b) => a.age - b.age)
    .map(({ id }) => id);
}

function matchesCreatorFilter(
  creatorState: CreatorState | undefined,
  filter: VideoFilterState["creator"]
): boolean {
  const followed = creatorState?.followed ?? false;
  return filter === "all" || (filter === "followed" ? followed : !followed);
}

export function getWatchStatus(videoState: VideoState | undefined): Exclude<VideoFilterState["watched"], "all"> {
  const progress = Math.max(videoState?.currentWatchPercentage ?? 0, videoState?.historicalMaxWatchPercentage ?? 0);
  return progress > 0.9 ? "yes" : progress >= 0.1 ? "partial" : "no";
}

function matchesWatchedFilter(videoState: VideoState | undefined, filter: VideoFilterState["watched"]): boolean {
  return filter === "all" || filter === getWatchStatus(videoState);
}

export function getVideoResumeSeconds(timecode: string, videoState: VideoState): number {
  if (getWatchStatus(videoState) !== "partial") return 0;
  const progress = videoState.currentWatchPercentage ?? videoState.historicalMaxWatchPercentage;
  const seconds = getDurationInSecondsFromTimecode(timecode) * progress;
  return Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
}

function getEffectiveVideoTagNames(
  videoId: string,
  tagState: VideoTagState,
  creatorState?: CreatorState
): string[] {
  const exceptions = creatorState?.videoStates?.[videoId]?.creatorTagExceptions ?? [];
  const creatorTags = (creatorState?.tags ?? []).filter(
    (tag) => !hasTag(exceptions, tag)
  );
  return [...(tagState.allVideoTags[videoId] ?? []), ...creatorTags];
}

export function getCreatorExploreMatches(creator: Creator, state: AppState): [creatorId: string, videoId: string][] {
  const { creatorStates, videoTagState } = state;
  const topicNames = new Set(Object.values(videoTagState.allTags)
    .filter((tag) => !tag.isCollection)
    .map(({ name }) => name.trim().toLowerCase()));
  const hiddenVideos = new Set((state.playlistStates.x?.videoIds ?? []).map(([creatorId, videoId]) => `${creatorId}/${videoId}`));

  function topicTags(creatorId: string, videoId: string) {
    return new Set(getEffectiveVideoTagNames(videoId, videoTagState, creatorStates[creatorId])
      .map((name) => name.trim().toLowerCase())
      .filter((name) => topicNames.has(name)));
  }

  const referenceTags = Object.keys(creator.videos)
    .map((videoId) => topicTags(creator.ucid, videoId))
    .filter((tags) => tags.size >= 2);
  if (!referenceTags.length) return [];

  const relevantTags = new Set(referenceTags.flatMap((tags) => [...tags]));
  const matches: { id: [string, string]; similarity: number; shared: number }[] = [];
  for (const candidate of Object.values(AllCreators)) {
    if (candidate.ucid === creator.ucid || creatorStates[candidate.ucid]?.doNotShow) continue;
    for (const videoId of Object.keys(candidate.videos)) {
      if (hiddenVideos.has(`${candidate.ucid}/${videoId}`)) continue;
      const tags = topicTags(candidate.ucid, videoId);
      const comparable = [...tags].filter((tag) => relevantTags.has(tag));
      if (comparable.length < 2) continue;

      let bestSimilarity = 0;
      let bestShared = 0;
      for (const reference of referenceTags) {
        const shared = comparable.filter((tag) => reference.has(tag)).length;
        if (shared < 2) continue;
        const similarity = shared / (reference.size + tags.size - shared);
        if (similarity > bestSimilarity || (similarity === bestSimilarity && shared > bestShared)) {
          bestSimilarity = similarity;
          bestShared = shared;
        }
      }
      if (bestSimilarity >= 0.5) {
        matches.push({ id: [candidate.ucid, videoId], similarity: bestSimilarity, shared: bestShared });
      }
    }
  }
  return matches.sort((a, b) => b.similarity - a.similarity || b.shared - a.shared).map(({ id }) => id);
}

export function filterVideoIdsByIncludedTags(
  videoIds: string[],
  includeTagNames: string[],
  tagState: VideoTagState,
  creatorState?: CreatorState,
  operators?: TagOperator[],
  order?: number[],
  videos?: Record<string, Video>,
): string[] {
  if (includeTagNames.length === 0) return videoIds;

  return videoIds.filter((videoId) => {
    const videoTags = getEffectiveVideoTagNames(videoId, tagState, creatorState);
    return matchesIncludedTags(videoTags, includeTagNames, operators, order, videos?.[videoId]?.title);
  });
}

export function getVideoIdsForTag(tagName: string, tagState: VideoTagState, creatorStates: Record<string, CreatorState>): [string, string][] {
  return Object.values(AllCreators).flatMap((creator) =>
    filterVideoIdsByIncludedTags(
      Object.keys(creator.videos), [tagName], tagState, creatorStates[creator.ucid]
    ).map((videoId): [string, string] => [creator.ucid, videoId])
  );
}

export function filterVideoIdsByExcludedTags(
  videoIds: string[],
  excludeTagNames: string[],
  tagState: VideoTagState,
  creatorState?: CreatorState,
  videos?: Record<string, Video>,
): string[] {
  if (excludeTagNames.length === 0) return videoIds;

  return videoIds.filter((videoId) => {
    const videoTags = getEffectiveVideoTagNames(videoId, tagState, creatorState);

    return !excludeTagNames.some((name) => matchesTagFilter(videoTags, name, videos?.[videoId]?.title));
  });
}

// The way we're returning data RIGHT NOW, 
// it is most economical to filter videos *one creator at a time*
export function filterVideosForCreator(
  creatorId: string,
  creatorState: CreatorState,
  filters: VideoFilterState,
  inputVideoIds: Record<string, Video>,
  tagState: VideoTagState,
  maxResultsPerCreator?: number
): [creatorId: string, videoId: string][] {
  if (!matchesCreatorFilter(creatorState, filters.creator)) return [];

  // Start with this creator's video IDs.
  let candidateVideoIds = Object.values(inputVideoIds).map(
    (video) => video.video_id
  );

  // INCLUDE TAGS: AND groups joined by OR.
  candidateVideoIds = filterVideoIdsByIncludedTags(
    candidateVideoIds,
    filters.includeTags,
    tagState,
    creatorState,
    filters.includeTagOperators,
    filters.includeTagOrder,
    inputVideoIds,
  );

  const outputVideoIds: [creatorId: string, videoId: string][] = [];

  // Apply watched and duration filters.
  for (const videoId of candidateVideoIds) {
    const video = inputVideoIds[videoId];
    if (!video || !matchesReleaseAge(video.release_date, filters.releaseAge)) continue;

    const videoState = creatorState.videoStates?.[videoId];

    if (!matchesWatchedFilter(videoState, filters.watched)) continue;

    // TIME
    const duration = getDurationInSecondsFromTimecode(video.timecode);

    if (
      duration >= filters.minTime * 60 &&
      (filters.maxTime === MAX_VIDEO_FILTER_TIME || duration <= filters.maxTime * 60)
    ) { outputVideoIds.push([creatorId, videoId]); }
  }

  // EXCLUDE TAGS: remove matching videos after the other filters.
  const finalVideoIds = filterVideoIdsByExcludedTags(
    outputVideoIds.map(([, videoId]) => videoId),
    filters.excludeTags,
    tagState,
    creatorState,
    inputVideoIds,
  );

  const finalVideoIdSet = new Set(finalVideoIds);

  const finalResults = outputVideoIds.filter(
    ([, videoId]) => finalVideoIdSet.has(videoId)
  );

  // Apply the result limit LAST.
  return maxResultsPerCreator !== undefined
    ? finalResults.slice(0, maxResultsPerCreator)
    : finalResults;
}

export function filterVideosFromPlaylist(
  playlistVideoIds: [string, string][],
  creatorStates: Record<string, CreatorState>,
  filters: VideoFilterState,
  tagState: VideoTagState,
  maxResults?: number
): [string, string][] {

  const results: [string, string][] = [];

  for (const [creatorId, videoId] of playlistVideoIds) {
    if (!matchesCreatorFilter(creatorStates[creatorId], filters.creator)) continue;

    const video = getVideoById(creatorId, videoId);
    if (!video || !matchesReleaseAge(video.release_date, filters.releaseAge)) continue;

    const videoState = creatorStates[creatorId]?.videoStates?.[videoId];

    // INCLUDE TAGS
    const videoTags = getEffectiveVideoTagNames(videoId, tagState, creatorStates[creatorId]);

    if (
      !matchesIncludedTags(videoTags, filters.includeTags, filters.includeTagOperators, filters.includeTagOrder, video.title)
    ) continue;

    // EXCLUDE TAGS
    if (
      filters.excludeTags.some((tag) => matchesTagFilter(videoTags, tag, video.title))
    ) continue;

    if (!matchesWatchedFilter(videoState, filters.watched)) continue;

    // DURATION
    const duration = getDurationInSecondsFromTimecode(video.timecode);

    if (
      duration < filters.minTime * 60 ||
      (filters.maxTime !== MAX_VIDEO_FILTER_TIME && duration > filters.maxTime * 60)
    ) continue;

    results.push([creatorId, videoId]);

    // Stop as soon as we have enough results
    if (maxResults !== undefined && results.length >= maxResults) {
      break;
    }
  }

  return results;
}



export function getDurationInSecondsFromTimecode(timecode: string): number {
  const parts = timecode.split(":").map(Number);
  let duration = 0;
  for (let i = 0; i < parts.length; i++) {
    duration += parts[parts.length - 1 - i] * Math.pow(60, i);
  }
  return duration;
} 

export function sameVideo(
  a: [string, string],
  b: [string, string]
): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

type VideoIdPair = [creatorId: string, videoId: string];

export function fillHomepageVideoSlots(
  previous: (VideoIdPair | null)[],
  candidates: VideoIdPair[],
  excludedCreators: ReadonlyMap<number, string>,
  limit: number,
): (VideoIdPair | null)[] {
  const available = new Map(candidates.map((id) => [JSON.stringify(id), id]));
  const slots = previous.map((id) => {
    if (id && available.delete(JSON.stringify(id))) return id;
    return null;
  });

  for (const index of [...excludedCreators.keys(), ...slots.keys()]) {
    if (slots[index]) continue;
    const excludedCreator = excludedCreators.get(index);
    for (const [key, candidate] of available) {
      if (candidate[0] === excludedCreator) continue;
      slots[index] = candidate;
      available.delete(key);
      break;
    }
  }

  for (const candidate of available.values()) {
    if (slots.length >= limit) break;
    slots.push(candidate);
  }

  return slots;
}
