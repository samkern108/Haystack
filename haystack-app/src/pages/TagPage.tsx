import { CreatorActionsPopover } from "../features/creators/CreatorActionsPopover";
import type { CSSProperties } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CreatorAvatar } from "../features/creators/CreatorAvatar";
import { CommunityLinks } from "../features/communities/CommunityLinks";
import { AppRoutes } from "../features/nav/routes";
import { VideoGrid } from "../features/videos/VideoGrid";
import { getCreatorState, type Action, type AppState } from "../state/state";
import { AllCreators } from "../state/types";
import { hasTag } from "../utils/taghelpers";
import { getVideoIdsForTag, sortVideosByReleaseDate } from "../utils/videohelpers";
import "./CollectionsPage.css";

interface TagPageProps {
  state: AppState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function TagPage({ state, dispatch }: TagPageProps) {
  const [params] = useSearchParams();
  const name = params.get("tag");
  const { allTags } = state.videoTagState;
  const tag = name !== null && Object.hasOwn(allTags, name) ? allTags[name] : undefined;
  const videos = tag ? sortVideosByReleaseDate(getVideoIdsForTag(tag.name, state.videoTagState, state.creatorStates)) : [];
  const taggedCreators = tag ? Object.values(AllCreators)
    .filter((creator) => hasTag(state.creatorStates[creator.ucid]?.tags ?? [], tag.name))
    .sort((a, b) => a.name.localeCompare(b.name)) : [];

  return (
    <main className="tag-detail-page">
      <Link to={AppRoutes.TAGS}>← All tags</Link>
      {tag ? (
        <>
          <h1>
            <span className="collection-title" style={{ "--collection-color": tag.color } as CSSProperties}>
              {tag.emoji} {tag.name}
            </span>
          </h1>
          <details className="tagged-creators" key={tag.name}>
            <summary>Creators Tagged {tag.name} ({taggedCreators.length})</summary>
            {taggedCreators.length > 0 ? (
              <ul className="tagged-creators-list">
                {taggedCreators.map((creator) => (
                  <li key={creator.ucid}>
                    <CreatorActionsPopover creatorId={creator.ucid} creatorName={creator.name} creatorState={getCreatorState(state, creator.ucid)} dispatch={dispatch}>
                      <Link to={AppRoutes.creator(creator.ucid)}>
                        <CreatorAvatar url={creator.avatar.url} name="" creatorState={getCreatorState(state, creator.ucid)} />
                        {creator.name}
                      </Link>
                    </CreatorActionsPopover>
                  </li>
                ))}
              </ul>
            ) : <p>No creators with this tag yet.</p>}
          </details>
          <CommunityLinks communities={(state.communities ?? []).filter((community) => community.sourceTag === tag.name || community.tagNames.includes(tag.name))} />
          <p>{videos.length === 1 ? "1 video" : `${videos.length} videos`}</p>
          {videos.length > 0 ? (
            <VideoGrid
              state={state}
              dispatch={dispatch}
              videoIds={videos}
              displayCreator
              maxColumns={3}
              maxRows={Math.ceil(videos.length / 3)}
            />
          ) : <p>No videos with this tag yet.</p>}
        </>
      ) : <h1>Tag not found</h1>}
    </main>
  );
}
