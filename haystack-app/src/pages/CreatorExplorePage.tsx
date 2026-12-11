import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { CreatorActionsPopover } from "../features/creators/CreatorActionsPopover";
import { CreatorAvatar } from "../features/creators/CreatorAvatar";
import { similarityReasons } from "../features/creators/similarityReasons";
import { AppRoutes } from "../features/nav/routes";
import { VideoGrid } from "../features/videos/VideoGrid";
import { getAppliedVideoFilters, getCreatorState, getSimilarCreatorIds, getSimilarCreatorReason, type Action, type AppState } from "../state/state";
import { AllCreators } from "../state/types";
import { filterVideosFromPlaylist, getCreatorExploreMatches } from "../utils/videohelpers";
import "./CreatorPage.css";

interface CreatorExplorePageProps {
  state: AppState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function CreatorExplorePage({ state, dispatch }: CreatorExplorePageProps) {
  const { creatorId } = useParams();
  const creator = creatorId && Object.hasOwn(AllCreators, creatorId) ? AllCreators[creatorId] : undefined;
  const matches = useMemo(() => creator ? getCreatorExploreMatches(creator, state) : [], [creator, state]);

  if (!creator) {
    return (
      <main className="creator-page">
        <h1>Creator not found</h1>
        <Link to={AppRoutes.CREATORS}>Browse creators</Link>
      </main>
    );
  }

  const relatedIds = new Set([
    ...getSimilarCreatorIds(state, creator.ucid),
    ...matches.map(([id]) => id),
  ]);
  const relatedCreators = Array.from(relatedIds)
    .filter((id) => id !== creator.ucid && Object.hasOwn(AllCreators, id) && !state.creatorStates[id]?.doNotShow)
    .slice(0, 12)
    .map((id) => AllCreators[id]);

  const filters = getAppliedVideoFilters(state);
  const watchLater = filters.inWatchLater
    ? new Set((state.playlistStates.watchlater?.videoIds ?? []).map(([id, videoId]) => `${id}/${videoId}`))
    : undefined;
  const videoIds = filterVideosFromPlaylist(
    watchLater ? matches.filter(([id, videoId]) => watchLater.has(`${id}/${videoId}`)) : matches,
    state.creatorStates, filters, state.videoTagState, 12,
  );

  return (
    <main className="creator-page creator-explore-page" key={creator.ucid}>
      <header className="creator-page-header">
        <img src={creator.avatar.url} alt="" />
        <div>
          <h1>Explore {creator.name}</h1>
          <Link to={AppRoutes.creator(creator.ucid)}>View creator profile</Link>
        </div>
      </header>

      <section aria-labelledby="related-creators-heading">
        <h2 id="related-creators-heading">Related creators</h2>
        {relatedCreators.length ? (
          <ul className="similar-creators-list">
            {relatedCreators.map((related) => {
              const creatorState = getCreatorState(state, related.ucid);
              const reasonId = getSimilarCreatorReason(state, creator.ucid, related.ucid);
              const reason = similarityReasons.find(({ id }) => id === reasonId);
              return (
                <li key={related.ucid}>
                  <CreatorActionsPopover creatorId={related.ucid} creatorName={related.name} creatorState={creatorState} dispatch={dispatch}>
                    <Link to={AppRoutes.creator(related.ucid)}>
                      <CreatorAvatar url={related.avatar.url} name="" creatorState={creatorState} />
                      {related.name}
                      {reason && <span role="img" aria-label={reason.label} title={reason.label}>{reason.emoji}</span>}
                    </Link>
                  </CreatorActionsPopover>
                </li>
              );
            })}
          </ul>
        ) : <p>No related creators yet.</p>}
      </section>

      <section aria-labelledby="related-videos-heading">
        <h2 id="related-videos-heading">Videos with shared tags</h2>
        {videoIds.length ? (
          <VideoGrid state={state} dispatch={dispatch} videoIds={videoIds} displayCreator maxColumns={4} maxRows={3} />
        ) : (
          <p>{matches.length ? "No matching videos with your current filters." : "No videos from other creators share enough tags yet."}</p>
        )}
      </section>
    </main>
  );
}
