import { includedTagSignature, remapTagOperators, remapTagOrder, type TagOperator } from "../utils/tagfilterlogic";
import { canSetTagParent, hasQuotationMarks, hasTag, sameTag, resolveTagName } from "../utils/taghelpers";
import { SYSTEM_VIDEO_LABELS, type VideoLabelId, type VideoLabel, type VideoLabelIdOrNone } from "../features/labels/labels";
import type { CreatorFilter, WatchedFilter } from "../features/filtering/VideoFilterMenu";
import { sameVideo } from "../utils/videohelpers";
import { AllCreators, type VideoTag } from "./types";
import { MAX_VIDEO_FILTER_TIME } from "../features/filtering/constants";
import type { SimilarityReason } from "../features/creators/similarityReasons";

/* -----------------------------
   STATE
------------------------------ */

export interface VideoState {
  creatorTagExceptions?: string[];
  currentWatchPercentage: number;
  historicalMaxWatchPercentage: number;
  // TODO(samkern) – add the ability for users to manually mark a video as "watched"
  // then set the historicalMaxWatchPercentage as 100%
  videoLabelId?: VideoLabelIdOrNone;
  comment?: string;
  // Older saves omit this field and start at zero.
  homepageAppearanceCount?: number;
  homepageUnopenedAppearances?: number;
  homepageDeprioritizedThrough?: number;
}

export interface CreatorState {
  tags?: string[];
  followed: boolean;
  favorite: boolean;
  recommendationComment?: string;
  doNotShow?: boolean;
  videoStates: Record<string, VideoState>;
}

export interface VideoFilterState {
  creator: CreatorFilter;
  watched: WatchedFilter;
  minTime: number;
  maxTime: number;
  includeTags: string[];
  includeTagOperators?: TagOperator[];
  includeTagOrder?: number[];
  excludeTags: string[];
  inWatchLater: boolean;
  releaseAge?: { direction: "older" | "newer"; minutes: number };
}

export type FilterPresetValues = Pick<VideoFilterState,
  "creator" | "watched" | "minTime" | "maxTime" | "includeTags" | "includeTagOperators" | "includeTagOrder" | "excludeTags" | "releaseAge">;

export interface FilterPreset {
  color?: string;
  emoji?: string;
  id: string;
  name: string;
  filters: FilterPresetValues;
}

function presetValues(filters: VideoFilterState): FilterPresetValues {
  return {
    creator: filters.creator,
    watched: filters.watched,
    minTime: filters.minTime,
    maxTime: filters.maxTime,
    includeTags: [...filters.includeTags],
    includeTagOperators: remapTagOperators(filters.includeTags, filters.includeTags, filters.includeTagOperators),
    includeTagOrder: [...(filters.includeTagOrder ?? [])],
    excludeTags: [...filters.excludeTags],
    releaseAge: filters.releaseAge,
  };
}

export function matchesFilterPreset(filters: FilterPresetValues, preset: FilterPresetValues): boolean {
  const sameTags = (a: string[], b: string[]) => {
    const normalize = (names: string[]) => [...new Set(names.map((name) => name.trim().toLowerCase()))].sort();
    return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
  };
  return filters.creator === preset.creator && filters.watched === preset.watched
    && filters.minTime === preset.minTime && filters.maxTime === preset.maxTime
    && filters.releaseAge?.direction === preset.releaseAge?.direction
    && filters.releaseAge?.minutes === preset.releaseAge?.minutes
    && includedTagSignature(filters.includeTags, filters.includeTagOperators, filters.includeTagOrder) === includedTagSignature(preset.includeTags, preset.includeTagOperators, preset.includeTagOrder)
    && sameTags(filters.excludeTags, preset.excludeTags);
}

// TODO(Sam): Should creator tags be different from video tags?
// etc, comedy vs comedian?

// TODO(Sam): Shouldn't be called VideoTagState since we have Creators now

// TODO(Sam): For now, I'm putting tags in here,
// but I need to talk to Scott about how we store/load ALL community-submitted info.
export interface VideoTagState {
  allTags: Record<string, VideoTag>; 
  allVideoTags: Record<string, string[]>; // videoId, videoTagName[]
}

export interface PlaylistState {
  id: string;
  name: string;
  exclusive?: boolean;
  videoLabelId: VideoLabelId;
  description?: string;
  videoIds: [creatorId: string, videoId: string][];
}

export interface Community {
  id: string;
  name: string;
  creatorIds: string[];
  tagNames: string[];
  sourceTag?: string;
  createdFromTag?: boolean;
}

export type TagKind = "neither" | "collection" | "community";
type SimilarCreatorPair = [first: string, second: string, reason?: SimilarityReason];

export interface AppState {
  similarCreatorPairs?: SimilarCreatorPair[];
  communities?: Community[];
  filterPresets?: FilterPreset[];
  activeFilterPresetId?: string;
  videoFiltersPaused?: boolean;
  homepageVisitCount?: number;
  creatorStates: Record<string, CreatorState>;
  playlistStates: Record<string, PlaylistState>;

  videoFilterStates: VideoFilterState;

  videoTagState: VideoTagState;
}

/* -----------------------------
   ACTION TYPES
------------------------------ */

export type Action =
  | { type: "SET_SIMILAR_CREATOR"; creatorId: string; similarCreatorId: string; included: boolean }
  | { type: "SET_SIMILAR_CREATOR_REASON"; creatorId: string; similarCreatorId: string; reason?: SimilarityReason }
  | { type: "CREATE_COMMUNITY"; id: string; name: string }
  | { type: "SET_COMMUNITY_CREATOR"; communityId: string; creatorId: string; included: boolean }
  | { type: "SET_COMMUNITY_TAG"; communityId: string; tagName: string; included: boolean }
  | { type: "TOGGLE_VIDEO_FILTERS_PAUSED" }
  | { type: "REMOVE_TAG"; tagName: string }
  | { type: "SET_TAG_PARENT"; tagName: string; parentName?: string }
  | { type: "CREATE_COLLECTION"; name: string; color: string }
  | { type: "SET_TAG_KIND"; tagName: string; kind: TagKind; communityId?: string }
  | { type: "SET_TAG_EMOJI"; tagName: string; emoji: string }
  | { type: "RENAME_TAG" | "MERGE_TAG"; source: string; target: string }
  | { type: "SAVE_FILTER_PRESET"; id: string; name: string; color?: string; emoji?: string }
  | { type: "TOGGLE_FILTER_PRESET"; id: string }
  | { type: "DELETE_FILTER_PRESET"; id: string }
  | { type: "OVERWRITE_FILTER_PRESET"; id: string }
  | {
      type: "TOGGLE_CREATOR_TAG_EXCEPTION";
      creatorId: string;
      videoId: string;
      tagName: string;
    }
  | {
      type: "ADD_CREATOR_TAG" | "REMOVE_CREATOR_TAG";
      creatorId: string;
      tagName: string;
    }
  | {
      type: "SET_VIDEO_FILTERS";
      filters: VideoFilterState;
    }
  | {
      type: "ADD_NEW_VIDEO_TAG";
      tagName: string;
    }
  | {
      type: "UPDATE_TAGS_FOR_VIDEO";
      videoId: string;
      tagName: string;
    }
  | {
      type: "TOGGLE_CREATOR_FLAG";
      creatorId: string;
      field: "followed" | "favorite" | "doNotShow";
    }
  | { type: "SET_CREATOR_RECOMMENDATION"; creatorId: string; comment: string | null }
  | {
      type: "SET_VIDEO_LABEL";
      creatorId: string;
      videoId: string;
      videoLabel: VideoLabel;
    }
  | {
      type: "SET_WATCH_PERCENTAGE";
      creatorId: string;
      videoId: string;
      value: number;
    }
  | {
      type: "SET_COMMENT";
      creatorId: string;
      videoId: string;
      comment: string;
    }
  | { type: "START_HOMEPAGE_VISIT" }
  | { type: "RECORD_VIDEO_OPEN"; creatorId: string; videoId: string }
  | { type: "RECORD_HOMEPAGE_APPEARANCES"; videoIds: [creatorId: string, videoId: string][] };

/* -----------------------------
   INITIAL STATE
------------------------------ */

export const DEFAULT_VIDEO_FILTERS: VideoFilterState = {
  creator: "all",
  watched: "all",
  minTime: 0,
  maxTime: MAX_VIDEO_FILTER_TIME,
  includeTags: [],
  excludeTags: [],
  inWatchLater: false,
};

export const DEFAULT_VIDEO_TAGS: VideoTagState = {
  allVideoTags: {},
  allTags: {},
}

function createInitialPlaylistStates(): Record<string, PlaylistState> {
  const initialPlaylists = {} as Record<string, PlaylistState>;
  initialPlaylists['love'] = {
    id: 'love',
    name: 'Favorites (Private)',
    videoLabelId: "love",
    exclusive: true,
    videoIds: []
  };
  initialPlaylists['star'] = {
    id: 'star',
    name: 'Favorites (public)',
    videoLabelId: "star",
    exclusive: true,
    videoIds: []
  };
  initialPlaylists['x'] = {
    id: 'x',
    name: 'x',
    videoLabelId: "x",
    exclusive: true,
    videoIds: []
  };
  initialPlaylists['watchlater'] = {
    id: 'watchlater',
    name: 'Watch Later',
    videoLabelId: "watchlater",
    exclusive: false,
    videoIds: []
  };
  return initialPlaylists;
}

// TODO(sam)
// Depending on how we retrieve new creators from the backend,
// we may want to initialize differently (or repeatedly)
export const initialState: AppState = {
  creatorStates: Object.values(AllCreators).reduce((acc, creator) => {
    acc[creator.ucid] = {
      followed: false,
      favorite: false,
      doNotShow: false,
      videoStates: Object.keys(creator.videos).reduce((videoAcc, videoId) => {
        videoAcc[videoId] = {
          currentWatchPercentage: 0,
          historicalMaxWatchPercentage: 0,
          videoLabelId: null,
          comment: "",
          homepageAppearanceCount: 0,
        };
        return videoAcc;
      }, {} as Record<string, VideoState>),
    };
    return acc;
  }, {} as Record<string, CreatorState>),
  playlistStates: createInitialPlaylistStates(),
  filterPresets: [],
  videoFilterStates: DEFAULT_VIDEO_FILTERS,
  videoTagState: DEFAULT_VIDEO_TAGS,
};

/* -----------------------------
   SAFE READ HELPERS
------------------------------ */

export function getPlaylistState(state: AppState, playlistId: string): PlaylistState {
  return state.playlistStates?.[playlistId] ?? {};
}

export function getCreatorState(state: AppState, creatorId: string): CreatorState {
  return state.creatorStates?.[creatorId] ?? { followed: false, favorite: false, videoStates: {} };
}

export function getSimilarCreatorIds(state: AppState, creatorId: string): string[] {
  return (state.similarCreatorPairs ?? []).flatMap(([first, second]) =>
    first === creatorId ? [second] : second === creatorId ? [first] : []
  );
}

export function getSimilarCreatorReason(state: AppState, creatorId: string, similarCreatorId: string) {
  return state.similarCreatorPairs?.find(([first, second]) =>
    first === creatorId && second === similarCreatorId || first === similarCreatorId && second === creatorId
  )?.[2];
}

export function getVideoState(state: AppState, creatorId: string, videoId: string): VideoState | undefined {
  return state.creatorStates?.[creatorId]?.videoStates?.[videoId] ?? undefined;
}

const homepageAppearanceThreshold = 3;
const homepageDeprioritizationVisits = 10;

export function isHomepageVideoDeprioritized(video: VideoState | undefined, visit: number): boolean {
  // Saves from before open tracking used the lifetime count alone.
  const legacyCooldown = video?.homepageUnopenedAppearances === undefined
    && (video?.homepageAppearanceCount ?? 0) >= homepageAppearanceThreshold;
  const through = video?.homepageDeprioritizedThrough ?? (legacyCooldown ? homepageDeprioritizationVisits : 0);
  return visit <= through;
}

export function getVideoFilterState(state: AppState): VideoFilterState {
  return state.videoFilterStates ?? DEFAULT_VIDEO_FILTERS;
}

export function getAppliedVideoFilters(state: AppState): VideoFilterState {
  return state.videoFiltersPaused ? DEFAULT_VIDEO_FILTERS : getVideoFilterState(state);
}

export function getTagByName(tagName: string, tagsState: VideoTagState): VideoTag | undefined {
  return tagsState.allTags[resolveTagName(Object.keys(tagsState.allTags), tagName)];
}

export function getTagsForVideo(state: AppState, videoId: string): VideoTag[] {
  const tagNames = state.videoTagState.allVideoTags?.[videoId] ?? [];
  const videoTags = tagNames.flatMap(tagName => {
    const tag = state.videoTagState.allTags[tagName];
    return tag ? [tag] : [];
  });  
  return videoTags;
}

export function getTagsForCreator(state: AppState, creatorId: string): VideoTag[] {
  return (state.creatorStates[creatorId]?.tags ?? []).flatMap((name) => {
    const tag = state.videoTagState.allTags[name];
    return tag ? [tag] : [];
  });
}

export function getVideoCountForTag(
  tagName: string,
  tagsState: VideoTagState,
  creatorStates: Record<string, CreatorState>
): number {
  const videoIds = new Set(
    Object.entries(tagsState.allVideoTags)
      .filter(([, tagNames]) => hasTag(tagNames, tagName))
      .map(([videoId]) => videoId)
  );

  for (const [creatorId, creatorState] of Object.entries(creatorStates)) {
    if (!hasTag(creatorState.tags ?? [], tagName)) continue;

    for (const videoId of Object.keys(AllCreators[creatorId]?.videos ?? {})) {
      const exceptions = creatorState.videoStates?.[videoId]?.creatorTagExceptions ?? [];
      if (!hasTag(exceptions, tagName)) videoIds.add(videoId);
    }
  }

  return videoIds.size;
}

/* -----------------------------
   REDUCER HELPERS
------------------------------ */

function toggleVideoInPlaylist(
  state: AppState,
  playlistId: string,
  videoId: [creatorId: string, videoId: string]
): AppState {
  const playlistState = getPlaylistState(state, playlistId);
  const playlistStates = { ...state.playlistStates };

  // If this is an exclusive playlist, remove the video
  // from all other exclusive playlists.
  if (playlistState.exclusive) {
    Object.entries(playlistStates).forEach(([otherPlaylistId, otherPlaylist]) => {
      if (
        otherPlaylistId !== playlistId &&
        otherPlaylist.exclusive &&
        otherPlaylist.videoIds.some(id => sameVideo(id, videoId))
      ) {
        playlistStates[otherPlaylistId] = {
          ...otherPlaylist,
          videoIds: otherPlaylist.videoIds.filter(
            id => !sameVideo(id, videoId)
          ),
        };
      }
    });
  }

  const currentVideos = playlistStates[playlistId].videoIds;
  const alreadyIncluded = currentVideos.some(id => sameVideo(id, videoId));

  const nextVideos = alreadyIncluded
    ? currentVideos.filter(id => !sameVideo(id, videoId))
    : [...currentVideos, videoId];

  playlistStates[playlistId] = {
    ...playlistStates[playlistId],
    videoIds: nextVideos,
  };

  return {
    ...state,
    playlistStates,
  };
}

/* -----------------------------
   REDUCER
------------------------------ */

function detachCommunityTag(communities: Community[], tagName: string): Community[] {
  return communities.flatMap((community) => {
    if (community.sourceTag !== tagName) return [community];
    if (community.createdFromTag && !community.creatorIds.length && !community.tagNames.length) return [];
    return [{ ...community, sourceTag: undefined, createdFromTag: undefined }];
  });
}

export function getCommunityCreatorIds(state: AppState, community: Community): string[] {
  const { sourceTag } = community;
  if (!sourceTag) return community.creatorIds;

  const taggedIds = Object.keys(AllCreators).filter((id) =>
    hasTag(state.creatorStates[id]?.tags ?? [], sourceTag)
  );
  return [...new Set([...community.creatorIds, ...taggedIds])];
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "SET_SIMILAR_CREATOR":
    case "SET_SIMILAR_CREATOR_REASON": {
      const { creatorId, similarCreatorId } = action;
      if (creatorId === similarCreatorId) return state;

      const pair: SimilarCreatorPair = creatorId < similarCreatorId
        ? [creatorId, similarCreatorId] : [similarCreatorId, creatorId];
      const links = state.similarCreatorPairs ?? [];
      const matches = ([first, second]: SimilarCreatorPair) => first === pair[0] && second === pair[1];

      if (action.type === "SET_SIMILAR_CREATOR_REASON") {
        const link = links.find(matches);
        if (!link || link[2] === action.reason) return state;
        const updated: SimilarCreatorPair = action.reason ? [pair[0], pair[1], action.reason] : pair;
        return { ...state, similarCreatorPairs: links.map((entry) => matches(entry) ? updated : entry) };
      }

      const { included } = action;
      if (included && !(Object.hasOwn(AllCreators, creatorId) && Object.hasOwn(AllCreators, similarCreatorId))) return state;
      if (links.some(matches) === included) return state;
      return { ...state, similarCreatorPairs: included ? [...links, pair] : links.filter((link) => !matches(link)) };
    }
    case "CREATE_COMMUNITY": {
      const communities = state.communities ?? [];
      const name = action.name.trim();
      if (!name || communities.some((community) => community.id === action.id || sameTag(community.name, name))) return state;
      return { ...state, communities: [...communities, { id: action.id, name, creatorIds: [], tagNames: [] }] };
    }
    case "SET_COMMUNITY_CREATOR":
    case "SET_COMMUNITY_TAG": {
      const communities = state.communities ?? [];
      const community = communities.find(({ id }) => id === action.communityId);
      if (!community) return state;

      const isCreator = action.type === "SET_COMMUNITY_CREATOR";
      const field = isCreator ? "creatorIds" : "tagNames";
      const value = isCreator ? action.creatorId : action.tagName;
      if (action.included && !Object.hasOwn(isCreator ? AllCreators : state.videoTagState.allTags, value)) return state;
      const current = community[field];
      if (current.includes(value) === action.included) return state;
      const updated = action.included ? [...current, value] : current.filter((item) => item !== value);
      return {
        ...state,
        communities: communities.map((item) => item.id === community.id ? { ...item, [field]: updated } : item),
      };
    }
    case "SET_TAG_PARENT": {
      const { tagName, parentName } = action;
      const { allTags } = state.videoTagState;
      if (!canSetTagParent(allTags, tagName, parentName) || allTags[tagName].parentName === parentName) return state;
      return {
        ...state,
        videoTagState: {
          ...state.videoTagState,
          allTags: { ...allTags, [tagName]: { ...allTags[tagName], parentName } },
        },
      };
    }
    case "REMOVE_TAG": {
      if (!Object.hasOwn(state.videoTagState.allTags, action.tagName)) return state;
      const remove = (names: string[]) => names.filter((name) => !sameTag(name, action.tagName));
      const cleanFilters = <T extends FilterPresetValues>(filters: T): T => ({
        ...filters, includeTags: remove(filters.includeTags), excludeTags: remove(filters.excludeTags),
        includeTagOperators: remapTagOperators(filters.includeTags, remove(filters.includeTags), filters.includeTagOperators),
        includeTagOrder: remapTagOrder(filters.includeTags, remove(filters.includeTags), filters.includeTagOrder),
      });
      const tagToRemove = state.videoTagState.allTags[action.tagName];
      const allTags = Object.fromEntries(Object.entries(state.videoTagState.allTags)
        .filter(([name]) => !sameTag(name, action.tagName))
        .map(([name, tag]) => [name, tag.parentName === action.tagName ? { ...tag, parentName: tagToRemove.parentName } : tag]));
      return {
        ...state,
        videoTagState: {
          ...state.videoTagState,
          allTags,
          allVideoTags: Object.fromEntries(Object.entries(state.videoTagState.allVideoTags)
            .map(([id, names]) => [id, remove(names)])),
        },
        creatorStates: Object.fromEntries(Object.entries(state.creatorStates).map(([id, creator]) => [id, {
          ...creator,
          tags: remove(creator.tags ?? []),
          videoStates: Object.fromEntries(Object.entries(creator.videoStates).map(([videoId, video]) => [videoId, {
            ...video,
            ...(video.creatorTagExceptions ? { creatorTagExceptions: remove(video.creatorTagExceptions) } : {}),
          }])),
        }])),
        videoFilterStates: cleanFilters(getVideoFilterState(state)),
        communities: state.communities && detachCommunityTag(
          state.communities.map((community) => ({ ...community, tagNames: remove(community.tagNames) })), action.tagName
        ),
        filterPresets: state.filterPresets?.map((preset) => ({ ...preset, filters: cleanFilters(preset.filters) })),
      };
    }
    case "SET_TAG_KIND": {
      const { tagName, kind, communityId } = action;
      const { allTags } = state.videoTagState;
      if (!Object.hasOwn(allTags, tagName)) return state;

      let communities = state.communities ?? [];
      if (kind !== "community") {
        communities = detachCommunityTag(communities, tagName);
      } else if (!communities.some((community) => community.sourceTag === tagName)) {
        const existing = communities.find((community) => !community.sourceTag && sameTag(community.name, tagName));
        if (existing) {
          communities = communities.map((community) => community.id === existing.id ? { ...community, sourceTag: tagName } : community);
        } else {
          if (!communityId || communities.some((community) => community.id === communityId)) return state;
          communities = [...communities, {
            id: communityId, name: tagName, creatorIds: [], tagNames: [], sourceTag: tagName, createdFromTag: true,
          }];
        }
      }
      return {
        ...state,
        communities,
        videoTagState: {
          ...state.videoTagState,
          allTags: {
            ...allTags,
            [tagName]: { ...allTags[tagName], isCollection: kind === "collection" },
          },
        },
      };
    }
    case "SET_TAG_EMOJI": {
      if (!Object.hasOwn(state.videoTagState.allTags, action.tagName)) return state;
      return {
        ...state,
        videoTagState: {
          ...state.videoTagState,
          allTags: {
            ...state.videoTagState.allTags,
            [action.tagName]: { ...state.videoTagState.allTags[action.tagName], emoji: action.emoji || undefined },
          },
        },
      };
    }
    case "RENAME_TAG":
    case "MERGE_TAG": {
      const source = action.source;
      const target = action.type === "MERGE_TAG"
        ? resolveTagName(Object.keys(state.videoTagState.allTags).filter((name) => name !== source), action.target) : action.target.trim();
      const allTags = state.videoTagState.allTags;
      if (!target || source === target || !Object.hasOwn(allTags, source)) return state;
      if (action.type === "RENAME_TAG" && hasQuotationMarks(target)) return state;
      const targetExists = Object.keys(allTags).some((name) => name !== source && sameTag(name, target));
      if (action.type === "RENAME_TAG" ? targetExists : !targetExists) return state;

      const replace = (names: string[]) => {
        const result: string[] = [];
        for (const name of names) {
          const updated = sameTag(name, source) || sameTag(name, target) ? target : name;
          if (!hasTag(result, updated)) result.push(updated);
        }
        return result;
      };
      const replaceFilters = <T extends FilterPresetValues>(filters: T): T => ({
        ...filters, includeTags: replace(filters.includeTags), excludeTags: replace(filters.excludeTags),
        includeTagOrder: remapTagOrder(filters.includeTags.map((name) => sameTag(name, source) ? target : name), replace(filters.includeTags), filters.includeTagOrder),
        includeTagOperators: remapTagOperators(
          filters.includeTags.map((name) => sameTag(name, source) ? target : name),
          replace(filters.includeTags), filters.includeTagOperators
        ),
      });
      const updatedTags = { ...allTags };
      delete updatedTags[source];
      updatedTags[target] = targetExists ? allTags[target] : { ...allTags[source], name: target };
      for (const [name, tag] of Object.entries(updatedTags)) {
        if (tag.parentName !== source) continue;
        const parentName = targetExists && !canSetTagParent(allTags, name, target)
          ? allTags[source].parentName
          : target;
        updatedTags[name] = { ...tag, parentName };
      }
      let communities = state.communities?.map((community) => ({ ...community, tagNames: replace(community.tagNames) }));
      if (communities) {
        communities = targetExists
          ? detachCommunityTag(communities, source)
          : communities.map((community) => community.sourceTag === source ? {
            ...community,
            sourceTag: target,
            name: community.createdFromTag ? target : community.name,
          } : community);
      }

      return {
        ...state,
        videoTagState: {
          ...state.videoTagState,
          allTags: updatedTags,
          allVideoTags: Object.fromEntries(Object.entries(state.videoTagState.allVideoTags)
            .map(([id, names]) => [id, replace(names)])),
        },
        creatorStates: Object.fromEntries(Object.entries(state.creatorStates).map(([id, creator]) => {
          const tags = creator.tags ?? [];
          return [id, {
            ...creator,
            tags: replace(tags),
            videoStates: Object.fromEntries(Object.entries(creator.videoStates).map(([videoId, video]) => {
              const exceptions = video.creatorTagExceptions;
              if (!exceptions) return [videoId, video];
              // Merging keeps inheritance when either original creator tag applied.
              const inherited = [source, target].some((tag) => tags.includes(tag) && !exceptions.includes(tag));
              const renamed = replace(exceptions);
              return [videoId, {
                ...video,
                creatorTagExceptions: inherited ? renamed.filter((tag) => tag !== target) : renamed,
              }];
            })),
          }];
        })),
        videoFilterStates: replaceFilters(getVideoFilterState(state)),
        communities,
        filterPresets: state.filterPresets?.map((preset) => ({ ...preset, filters: replaceFilters(preset.filters) })),
      };
    }
    case "TOGGLE_CREATOR_TAG_EXCEPTION": {
      const creator = getCreatorState(state, action.creatorId);
      const video = creator.videoStates?.[action.videoId];
      if (!video || !hasTag(creator.tags ?? [], action.tagName)) return state;
      const exceptions = video.creatorTagExceptions ?? [];
      return {
        ...state,
        creatorStates: {
          ...state.creatorStates,
          [action.creatorId]: {
            ...creator,
            videoStates: {
              ...creator.videoStates,
              [action.videoId]: {
                ...video,
                creatorTagExceptions: hasTag(exceptions, action.tagName)
                  ? exceptions.filter((name) => !sameTag(name, action.tagName))
                  : [...exceptions, action.tagName],
              },
            },
          },
        },
      };
    }
    case "ADD_CREATOR_TAG":
    case "REMOVE_CREATOR_TAG": {
      const tagName = resolveTagName(Object.keys(state.videoTagState.allTags), action.tagName);
      if (!tagName) return state;
      const creator = getCreatorState(state, action.creatorId);
      const tags = creator.tags ?? [];
      const adding = action.type === "ADD_CREATOR_TAG";
      if (adding && hasQuotationMarks(tagName)) return state;
      if (adding === hasTag(tags, tagName)) return state;

      return {
        ...state,
        creatorStates: {
          ...state.creatorStates,
          [action.creatorId]: {
            ...creator,
            tags: adding ? [...tags, tagName] : tags.filter((tag) => !sameTag(tag, tagName)),
          },
        },
        videoTagState: adding ? {
          ...state.videoTagState,
          allTags: {
            ...state.videoTagState.allTags,
            [tagName]: Object.hasOwn(state.videoTagState.allTags, tagName)
              ? state.videoTagState.allTags[tagName]
              : { name: tagName, color: `hsl(${Math.floor(Math.random() * 360)}, 70%, 75%)` },
          },
        } : state.videoTagState,
      };
    }
    
    case "SAVE_FILTER_PRESET": {
      const name = action.name.trim();
      if (!name) return state;
      return {
        ...state,
        filterPresets: [...(state.filterPresets ?? []), {
          id: action.id, name, color: action.color ?? "#8bbde0", emoji: action.emoji?.trim() || undefined, filters: presetValues(getVideoFilterState(state)),
        }],
        activeFilterPresetId: action.id,
      };
    }

    case "OVERWRITE_FILTER_PRESET": {
      if (!state.filterPresets?.some((preset) => preset.id === action.id)) return state;
      return {
        ...state,
        filterPresets: state.filterPresets.map((preset) => preset.id === action.id
          ? { ...preset, filters: presetValues(getVideoFilterState(state)) } : preset),
      };
    }

    case "DELETE_FILTER_PRESET": {
      return {
        ...state,
        filterPresets: (state.filterPresets ?? []).filter((preset) => preset.id !== action.id),
        activeFilterPresetId: state.activeFilterPresetId === action.id ? undefined : state.activeFilterPresetId,
      };
    }

    case "TOGGLE_FILTER_PRESET": {
      const preset = state.filterPresets?.find((item) => item.id === action.id);
      if (!preset) return state;
      const deactivating = state.activeFilterPresetId === action.id;
      return {
        ...state,
        activeFilterPresetId: deactivating ? undefined : preset.id,
        videoFilterStates: {
          ...getVideoFilterState(state),
          ...presetValues(deactivating ? DEFAULT_VIDEO_FILTERS : {
            ...getVideoFilterState(state), ...preset.filters, releaseAge: preset.filters.releaseAge,
          }),
        },
      };
    }

    case "TOGGLE_VIDEO_FILTERS_PAUSED":
      return { ...state, videoFiltersPaused: !state.videoFiltersPaused };

    case "SET_VIDEO_FILTERS": {
      return {
        ...state,
        videoFilterStates: {
          ...action.filters,
          includeTagOrder: action.filters.includeTagOrder === getVideoFilterState(state).includeTagOrder
            ? remapTagOrder(getVideoFilterState(state).includeTags, action.filters.includeTags, action.filters.includeTagOrder)
            : remapTagOrder(action.filters.includeTags, action.filters.includeTags, action.filters.includeTagOrder),
          includeTagOperators: action.filters.includeTagOperators === getVideoFilterState(state).includeTagOperators
            ? remapTagOperators(getVideoFilterState(state).includeTags, action.filters.includeTags, action.filters.includeTagOperators)
            : remapTagOperators(action.filters.includeTags, action.filters.includeTags, action.filters.includeTagOperators),
        }
      };
    }

    case "CREATE_COLLECTION":
    case "ADD_NEW_VIDEO_TAG": {
      const isCollection = action.type === "CREATE_COLLECTION";
      const tagName = resolveTagName(Object.keys(state.videoTagState.allTags), isCollection ? action.name : action.tagName);
      if (!tagName || hasQuotationMarks(tagName)) return state;

      // Don't overwrite an existing tag.
      if (Object.hasOwn(state.videoTagState.allTags, tagName)) {
        return state;
      }

      const color = isCollection ? action.color : `hsl(${Math.floor(Math.random() * 360)}, 70%, 75%)`;

      return {
        ...state,
        videoTagState: {
          ...state.videoTagState,
          allTags: {
            ...state.videoTagState.allTags,
            [tagName]: {
              name: tagName,
              color,
              ...(isCollection ? { isCollection: true } : {}),
            },
          },
        },
      };
    }

    case "UPDATE_TAGS_FOR_VIDEO": {
      const { videoId } = action;
      const tagName = resolveTagName(Object.keys(state.videoTagState.allTags), action.tagName);
      if (!tagName) return state;
      const currentTags = state.videoTagState.allVideoTags[videoId] ?? [];
      const assigned = hasTag(currentTags, tagName);
      if (!assigned && hasQuotationMarks(tagName)) return state;

      const updatedTags = assigned
        ? currentTags.filter((tag) => !sameTag(tag, tagName))
        : [...currentTags, tagName];

      return {
        ...state,
        videoTagState: {
          ...state.videoTagState,
          allVideoTags: {
            ...state.videoTagState.allVideoTags,
            [videoId]: updatedTags,
          },
        },
      };
    }

    case "TOGGLE_CREATOR_FLAG": {
      const { creatorId, field } = action;

      const creator = getCreatorState(state, creatorId);

      return {
        ...state,
        creatorStates: {
          ...state.creatorStates,
          [creatorId]: {
            ...creator,
            [field]: !creator[field]
          }
        }
      };
    }

    case "SET_CREATOR_RECOMMENDATION": {
      const { creatorId, comment } = action;
      const creator = getCreatorState(state, creatorId);

      return {
        ...state,
        creatorStates: {
          ...state.creatorStates,
          [creatorId]: {
            ...creator,
            favorite: comment !== null,
            recommendationComment: comment?.trim() || undefined,
          },
        },
      };
    }

    case "SET_VIDEO_LABEL": {
      const { creatorId, videoId, videoLabel } = action;

      const creator = getCreatorState(state, creatorId);
      const videos = creator.videoStates ?? {};
      const video = videos[videoId] ?? {};

      let nextState = state;
      let next = video.videoLabelId === videoLabel.id ? null : videoLabel.id;
      if (videoLabel.associatedPlaylistId) {
        nextState = toggleVideoInPlaylist(
          nextState,
          videoLabel.associatedPlaylistId,
          [creatorId, videoId]
        );
        const remainingLabels = getVideoLabels(nextState, creatorId, videoId);
        next = remainingLabels.find(({ id }) => id === videoLabel.id)?.id
          ?? remainingLabels.find(({ id }) => id === video.videoLabelId)?.id
          ?? remainingLabels[0]?.id
          ?? null;
      }

      return {
        ...nextState,
        creatorStates: {
          ...nextState.creatorStates,
          [creatorId]: {
            ...creator,
            videoStates: {
              ...videos,
              [videoId]: {
                ...video,
                videoLabelId: next
              }
            }
          }
        }
      };
    }

    case "SET_WATCH_PERCENTAGE": {
      const { creatorId, videoId, value } = action;
      if (!Number.isFinite(value)) return state;

      const creator = getCreatorState(state, creatorId);
      const videos = creator.videoStates ?? {};
      const video = videos[videoId];

      const maxValue = Math.max(value, video?.currentWatchPercentage ?? 0, video?.historicalMaxWatchPercentage ?? 0);
      if (video?.currentWatchPercentage === value && video.historicalMaxWatchPercentage === maxValue) return state;

      return {
        ...state,
        creatorStates: {
          ...state.creatorStates,
          [creatorId]: {
            ...creator,
            videoStates: {
              ...videos,
              [videoId]: {
                ...video,
                currentWatchPercentage: value,
                historicalMaxWatchPercentage: maxValue,
              } 
            }
          }
        }
      };
    }

    case "START_HOMEPAGE_VISIT":
      return { ...state, homepageVisitCount: (state.homepageVisitCount ?? 0) + 1 };

    case "RECORD_VIDEO_OPEN": {
      const { creatorId, videoId } = action;
      const video = getVideoState(state, creatorId, videoId);
      if (!video || (video.homepageUnopenedAppearances === 0 && !video.homepageDeprioritizedThrough)) return state;

      const creator = getCreatorState(state, creatorId);
      return {
        ...state,
        creatorStates: {
          ...state.creatorStates,
          [creatorId]: {
            ...creator,
            videoStates: {
              ...creator.videoStates,
              [videoId]: { ...video, homepageUnopenedAppearances: 0, homepageDeprioritizedThrough: undefined },
            },
          },
        },
      };
    }

    case "RECORD_HOMEPAGE_APPEARANCES": {
      const visit = state.homepageVisitCount ?? 1;
      const updatedCreators = new Map<string, CreatorState>();
      for (const [creatorId, videoId] of action.videoIds) {
        const video = getVideoState(state, creatorId, videoId)
          ?? getVideoState(initialState, creatorId, videoId);
        if (!video) continue;

        let creator = updatedCreators.get(creatorId);
        if (!creator) {
          const current = getCreatorState(state, creatorId);
          creator = { ...current, videoStates: { ...current.videoStates } };
          updatedCreators.set(creatorId, creator);
        }

        const appearanceCount = video.homepageAppearanceCount ?? 0;
        const unopened = video.homepageUnopenedAppearances
          ?? (appearanceCount < homepageAppearanceThreshold ? appearanceCount : 0);
        const deprioritized = isHomepageVideoDeprioritized(video, visit);
        const nextUnopened = unopened + 1;
        const reachedThreshold = nextUnopened >= homepageAppearanceThreshold;

        creator.videoStates[videoId] = {
          ...video,
          homepageAppearanceCount: appearanceCount + 1,
          ...(!deprioritized && {
            homepageUnopenedAppearances: reachedThreshold ? 0 : nextUnopened,
            homepageDeprioritizedThrough: reachedThreshold ? visit + homepageDeprioritizationVisits : undefined,
          }),
        };
      }

      if (!updatedCreators.size) return state;
      return { ...state, creatorStates: { ...state.creatorStates, ...Object.fromEntries(updatedCreators) } };
    }

    case "SET_COMMENT": {
      const { creatorId, videoId, comment } = action;

      const creator = getCreatorState(state, creatorId);
      const videos = creator.videoStates ?? {};
      const video = videos[videoId] ?? {};

      return {
        ...state,
        creatorStates: {
          ...state.creatorStates,
          [creatorId]: {
            ...creator,
            videoStates: {
              ...videos,
              [videoId]: {
                ...video,
                comment
              }
            }
          }
        }
      };
    }

    default:
      return state;
  }
}

// Playlist membership retains every applied label.
export function getVideoLabels(state: AppState, creatorId: string, videoId: string): VideoLabel[] {
  return SYSTEM_VIDEO_LABELS.filter((label) =>
    label.associatedPlaylistId && state.playlistStates[label.associatedPlaylistId]?.videoIds.some(
      (id) => sameVideo(id, [creatorId, videoId])
    )
  );
}
