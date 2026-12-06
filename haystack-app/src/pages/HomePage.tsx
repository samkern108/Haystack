import { getCreatorState, getAppliedVideoFilters, isHomepageVideoDeprioritized, type Action, type AppState, type VideoFilterState } from "../state/state";
import { TestButton } from "../features/ui/TestButton";
import { AllCreators, type Creator } from "../state/types";
import { CreatorRow } from "../features/creators/CreatorRow";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { fillHomepageVideoSlots, filterVideosForCreator, filterVideosFromPlaylist, sameVideo } from "../utils/videohelpers";
import { VideoGrid } from "../features/videos/VideoGrid";
import { shuffleCreators } from "../utils/creatorhelpers";
import "../features/videos/VideoGrid.css";

interface HomePageProps {
  state: AppState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

interface HomepageLayout {
  filters: VideoFilterState;
  slots: ([creatorId: string, videoId: string] | null)[];
  excludedCreators: Map<number, string>;
}

export function HomePage(props: HomePageProps) {

  // SCROLL LOGIC
  // Load more creators when the user scrolls near the end of the page.
  const loadThreshold = 0.8;
  const [loadAmount, setLoadAmount] = useState(10);
  const lastLoadHeight = useRef(0);
  const previousHomepageVideos = useRef<Set<string> | null>(null);
  const [layout, setLayout] = useState<HomepageLayout | null>(null);
  // Freeze priorities for this visit so recording an appearance cannot reshuffle the grid.
  const [isDeprioritized] = useState(() => {
    const { creatorStates, homepageVisitCount = 0 } = props.state;
    return ([creatorId, videoId]: [string, string]) => isHomepageVideoDeprioritized(
      creatorStates[creatorId]?.videoStates?.[videoId],
      homepageVisitCount + 1,
    );
  });
  const { dispatch } = props;

  const filters = getAppliedVideoFilters(props.state);
  const maxColumns = 4;
  const maxRows = 3;
  const maxVideos = maxColumns * maxRows;

  // Keep the shuffled order stable; apply current filters when selecting videos.
  const creatorsList: Creator[] = useMemo(
    () => shuffleCreators(Object.values(AllCreators)), []);

  const hiddenVideoIds = useMemo(
    () => new Set((props.state.playlistStates.x?.videoIds ?? []).map((id) => JSON.stringify(id))),
    [props.state.playlistStates.x?.videoIds],
  );

  const { creatorStates } = props.state;

  const videoIdsFromPlaylist = useMemo(() => {
    const selectedPlaylistIds = [
      ...(filters.inWatchLater ? ["watchlater"] : []),
      ...(filters.inLove ? ["love"] : []),
    ];
    const seen = new Set<string>();
    const playlistVideoIds = selectedPlaylistIds
      .flatMap((id) => props.state.playlistStates[id]?.videoIds ?? [])
      .filter(([creatorId, videoId]) => {
        const key = JSON.stringify([creatorId, videoId]);
        if (creatorStates[creatorId]?.doNotShow || hiddenVideoIds.has(key) || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    const filteredVideoIds = filterVideosFromPlaylist(
      playlistVideoIds,
      creatorStates,
      filters,
      props.state.videoTagState
    );

    return filteredVideoIds;
  }, [props.state.playlistStates, creatorStates, filters, props.state.videoTagState, hiddenVideoIds]);

  const videoIdsFromAllCreators = useMemo(() => {
    const candidatesByCreator = creatorsList.map((creator) => {
      const creatorState = getCreatorState(props.state, creator.ucid);
      if (creatorState.doNotShow) return [];
      return filterVideosForCreator(
        creator.ucid,
        creatorState,
        filters,
        creator.videos,
        props.state.videoTagState,
      ).filter((id) => !hiddenVideoIds.has(JSON.stringify(id)));
    });
    const ids: [creatorId: string, videoId: string][] = [];

    // Give each creator one slot per round within each priority group.
    for (const deprioritized of [false, true]) {
      const groups = candidatesByCreator.map((videos) =>
        videos.filter((video) => isDeprioritized(video) === deprioritized)
      );
      const rounds = Math.min(maxVideos, Math.max(0, ...groups.map((videos) => videos.length)));
      for (let index = 0; index < rounds; index++) {
        for (const videos of groups) {
          if (videos[index]) ids.push(videos[index]);
        }
      }
    }

    return ids;
  }, [creatorsList, props.state.creatorStates, props.state.videoTagState, filters, maxVideos, isDeprioritized, hiddenVideoIds]);

  const hasPlaylistFilter = filters.inWatchLater || filters.inLove;
  const candidates = useMemo(
    () => hasPlaylistFilter
      ? videoIdsFromPlaylist.toSorted((a, b) => Number(isDeprioritized(a)) - Number(isDeprioritized(b)))
      : videoIdsFromAllCreators,
    [hasPlaylistFilter, videoIdsFromPlaylist, videoIdsFromAllCreators, isDeprioritized],
  );
  const activeLayout = layout?.filters === filters ? layout : null;
  const homepageVideoIds = useMemo(
    () => activeLayout
      ? fillHomepageVideoSlots(activeLayout.slots, candidates, activeLayout.excludedCreators, maxVideos)
      : candidates.slice(0, maxVideos),
    [activeLayout, candidates, maxVideos],
  );

  function dispatchGridAction(action: Action) {
    if (action.type === "SET_VIDEO_LABEL" && action.videoLabel.id === "x") {
      const index = homepageVideoIds.findIndex((id) =>
        id && sameVideo(id, [action.creatorId, action.videoId])
      );
      if (index >= 0) {
        const slots = [...homepageVideoIds];
        slots[index] = null;
        const excludedCreators = new Map(activeLayout?.excludedCreators);
        excludedCreators.set(index, action.creatorId);
        setLayout({ filters, slots, excludedCreators });
      }
    }
    dispatch(action);
  }

  useEffect(() => {
    const previousVideos = previousHomepageVideos.current;
    if (!previousVideos) dispatch({ type: "START_HOMEPAGE_VISIT" });

    const currentVideos = new Set<string>();
    const newAppearances = homepageVideoIds.flatMap((id) => {
      if (!id) return [];
      const key = JSON.stringify(id);
      const isNew = !currentVideos.has(key) && !previousVideos?.has(key);
      currentVideos.add(key);
      return isNew ? [id] : [];
    });

    previousHomepageVideos.current = currentVideos;
    if (newAppearances.length) {
      dispatch({ type: "RECORD_HOMEPAGE_APPEARANCES", videoIds: newAppearances });
    }
  }, [dispatch, homepageVideoIds]);

  console.log("REBUILDING HOMEPAGE");

  function renderVideosByCreator() {
    return (
      <section className="video-grid">
        {creatorsList.slice(0, loadAmount).map((creator) => {
          return (
            <CreatorRow
              key={creator.ucid}
              state={props.state}
              dispatch={props.dispatch} 
              creator={creator}
            />
          );
        })}
      </section>
    );
  }

  // TODO(Sam): Is there a way to cut down on the load time?
  // More economical: presorting? or... recognizing when to STOP?

  // Like, retrieve creators on a random/ranked basis and build a list
  // until we don't need to keep going, and then redo if the user reloads/changes filters?
 
  // TODO(Sam): We should only need to do this once, when filters are updated, correct?
  function renderVideoGrid() {

    console.log(hasPlaylistFilter ? "Rendering videos from playlist" : "Rendering videos from all creators");

    return (
          <VideoGrid
              key={'video-grid'}
              state={props.state}
              dispatch={dispatchGridAction}
              videoIds={homepageVideoIds}
              displayCreator={true}
              maxColumns={maxColumns}
              maxRows={maxRows}
            />
        )
  }

  useEffect(() => {
    const handleScroll = () => {
      const scrollHeight = document.documentElement.scrollHeight;
      const scrollPosition = window.scrollY + window.innerHeight;

      const nearBottom = scrollPosition >= scrollHeight * loadThreshold;
      const alreadyLoadedForThisHeight = scrollHeight === lastLoadHeight.current;

      if (nearBottom && !alreadyLoadedForThisHeight) {
        lastLoadHeight.current = scrollHeight;

        setLoadAmount((prev) =>
          Math.min(prev + 10, creatorsList.length)
        );
      }
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);
  // END SCROLL LOGIC

  if (!creatorsList || creatorsList.length === 0) {
    return <></>;
  }

  return (
    <div className="video-grid-container">
      { renderVideoGrid() }
    </div>
  );
}
