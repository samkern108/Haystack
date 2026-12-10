import { NavLink, useMatch, useNavigate } from "react-router-dom";
import { useEffect, useState, type ClipboardEvent } from "react";
import { AppRoutes, getProfilePathFromSearch } from "./routes";
import { VideoFilterMenu } from "../filtering/VideoFilterMenu";
import { type Action, type FilterPreset, type CreatorState, type VideoFilterState, type VideoTagState } from "../../state/state";
import { useTheme } from "../../hooks/useTheme";

import './NavBar.scss';

const filterPresetsEnabled = true;

interface NavBarProps {
  profileId: string;
  videoRecommendations: HTMLElement | null;
  filterPresets: FilterPreset[];
  activeFilterPresetId?: string;
  videoFilterState: VideoFilterState;
  videoFiltersPaused: boolean;
  videoTagState: VideoTagState;
  creatorStates: Record<string, CreatorState>;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function NavBar(props: NavBarProps) {

  const navigate = useNavigate();
  const videoPage = useMatch(AppRoutes.VIDEO);
  const creatorPage = useMatch(AppRoutes.CREATOR);
  const [query, setQuery] = useState("");
  const [recommendationsAtBottom, setRecommendationsAtBottom] = useState<HTMLElement | null>(null);
  const { theme, toggleTheme } = useTheme();

  const recommendations = props.videoRecommendations;
  useEffect(() => {
    if (!recommendations) return;

    function updateAtBottom() {
      const page = document.scrollingElement;
      const atBottom = page && page.scrollHeight - page.clientHeight - page.scrollTop <= 2;
      setRecommendationsAtBottom(atBottom ? recommendations : null);
    }

    updateAtBottom();
    const observer = new ResizeObserver(updateAtBottom);
    observer.observe(document.body);
    window.addEventListener("scroll", updateAtBottom, { passive: true });
    window.addEventListener("resize", updateAtBottom);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateAtBottom);
      window.removeEventListener("resize", updateAtBottom);
    };
  }, [recommendations]);

  function handleSearch(event: React.FormEvent) {
    event.preventDefault();

    if (!query.trim()) return;

    navigate(getProfilePathFromSearch(query, window.location.origin) ?? `${AppRoutes.SEARCH}?q=${encodeURIComponent(query.trim())}`);
  }

  function handleSearchPaste(event: ClipboardEvent<HTMLInputElement>) {
    const profilePath = getProfilePathFromSearch(event.clipboardData.getData("text"), window.location.origin);
    if (!profilePath) return;

    event.preventDefault();
    setQuery("");
    navigate(profilePath);
  }

  return (
    <header className="site-header" data-video-page={Boolean(videoPage)}>
    <div className="nav-bar">
      <NavLink to="/" end className={({ isActive }) => isActive ? "active" : ""}>
        <h1>Haystack</h1>
      </NavLink>

      <div className="buttons-bar">
        <form onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search..."
            aria-label="Search creators and videos"
            value={query}
            onPaste={handleSearchPaste}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>

        <NavLink to="/collections" className={({ isActive }) => isActive ? "active" : ""}>Collections</NavLink>

        <NavLink to="/tags" className={({ isActive }) => isActive ? "active" : ""}>Tags</NavLink>

        <NavLink to="/about" className={({ isActive }) => isActive ? "active" : ""}>
          About Us
        </NavLink>

        <NavLink to="/submitacreator" className={({ isActive }) => isActive ? "active" : ""}>
          Add A Creator
        </NavLink>

        <div className="app">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {theme === "light" ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                </>
              ) : (
                <path d="M20.8 15.5A9 9 0 0 1 8.5 3.2 9 9 0 1 0 20.8 15.5Z" />
              )}
            </svg>
          </button>
        </div>

        <NavLink
          to={AppRoutes.profile(props.profileId)}
          className={({ isActive }) =>
            `profile ${isActive ? "active" : ""}`
          }
          aria-label="Profile"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
          </svg>
        </NavLink>
      </div>
    </div>
        <VideoFilterMenu hiddenForVideoPage={Boolean(videoPage && (!recommendations || recommendationsAtBottom !== recommendations))} showFilterPresets={filterPresetsEnabled && !videoPage && !creatorPage} videoFiltersPaused={props.videoFiltersPaused} filterPresets={props.filterPresets} activeFilterPresetId={props.activeFilterPresetId} videoFilterState={props.videoFilterState} videoTagState={props.videoTagState} creatorStates={props.creatorStates} dispatch={props.dispatch} />
    </header>
  );
}
