import type { VideoFilterState } from "../../state/state";
import { BookmarkIcon, LoveIcon } from "../labels/icons";

interface PlaylistFiltersProps {
  videoFilterState: VideoFilterState;
  videoFiltersPaused: boolean;
  dispatch: React.ActionDispatch<[
    action: { type: "SET_VIDEO_FILTERS"; filters: VideoFilterState }
  ]>;
}

export function PlaylistFilters({ videoFilterState, videoFiltersPaused, dispatch }: PlaylistFiltersProps) {
  function toggleFilter(key: "inLove" | "inWatchLater") {
    dispatch({
      type: "SET_VIDEO_FILTERS",
      filters: { ...videoFilterState, [key]: !videoFilterState[key] },
    });
  }

  return (
    <div className="playlist-filters" role="group" aria-label="Playlist filters" data-paused={videoFiltersPaused}>
      <button
        type="button"
        className="playlist-filter playlist-filter-love"
        aria-label="Loved videos"
        title="Loved videos"
        aria-pressed={Boolean(videoFilterState.inLove)}
        onClick={() => toggleFilter("inLove")}
      >
        <LoveIcon aria-hidden="true" />
      </button>
      <button
        type="button"
        className="playlist-filter playlist-filter-watch-later"
        aria-label="Watch Later"
        title="Watch Later"
        aria-pressed={Boolean(videoFilterState.inWatchLater)}
        onClick={() => toggleFilter("inWatchLater")}
      >
        <BookmarkIcon aria-hidden="true" />
      </button>
    </div>
  );
}
