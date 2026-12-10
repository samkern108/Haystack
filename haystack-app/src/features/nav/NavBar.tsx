import { NavLink, useMatch, useNavigate } from "react-router-dom";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ClipboardEvent } from "react";
import { AppRoutes, getProfilePathFromSearch } from "./routes";
import { VideoFilterMenu } from "../filtering/VideoFilterMenu";
import { type Action, type FilterPreset, type CreatorState, type VideoFilterState, type VideoTagState } from "../../state/state";
import { useTheme } from "../../hooks/useTheme";

import './NavBar.scss';

const filterPresetsEnabled = true;
const navigationLinks = [
  { to: "/tags", label: "Tags" },
  { to: "/collections", label: "Collections" },
  { to: "/about", label: "About Us" },
  { to: "/submitacreator", label: "Add A Creator" },
];
const overflowItemCount = navigationLinks.length + 2;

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
  const [visibleCount, setVisibleCount] = useState(overflowItemCount);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { theme, toggleTheme } = useTheme();

  useLayoutEffect(() => {
    const nav = navRef.current;
    const button = menuButtonRef.current;
    const brand = nav?.querySelector(".nav-brand");
    const profile = nav?.querySelector(".profile");
    const buttons = nav?.querySelector(".buttons-bar");
    if (!nav || !button || !brand || !profile || !buttons) return;

    const items = Array.from(nav.querySelectorAll<HTMLElement>("[data-nav-index]"))
      .sort((a, b) => Number(a.dataset.navIndex) - Number(b.dataset.navIndex));

    function fitItems() {
      if (!nav || !button || !brand || !profile || !buttons) return;
      const style = getComputedStyle(nav);
      const availableWidth = nav.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        - brand.getBoundingClientRect().width - profile.getBoundingClientRect().width - parseFloat(style.columnGap);
      const gap = parseFloat(getComputedStyle(buttons).columnGap);
      const itemWidths = items.map((item) => item.getBoundingClientRect().width + gap);
      let occupied = itemWidths.reduce((sum, width) => sum + width, 0);
      let count = items.length;
      if (occupied > availableWidth) {
        occupied += button.getBoundingClientRect().width + gap;
        while (count > 0 && occupied > availableWidth) {
          occupied -= itemWidths[--count];
        }
      }
      setVisibleCount(count);
      if (count === items.length) setMenuOpen(false);
    }

    fitItems();
    const observer = new ResizeObserver(fitItems);
    for (const element of [nav, brand, profile, button, ...items]) observer.observe(element);
    return () => observer.disconnect();
  }, [visibleCount]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnOutsidePress(event: PointerEvent) {
      if (event.target instanceof Node &&
        !menuRef.current?.contains(event.target) && !menuButtonRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [menuOpen]);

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

    setMenuOpen(false);
    navigate(getProfilePathFromSearch(query, window.location.origin) ?? `${AppRoutes.SEARCH}?q=${encodeURIComponent(query.trim())}`);
  }

  function handleSearchPaste(event: ClipboardEvent<HTMLInputElement>) {
    const profilePath = getProfilePathFromSearch(event.clipboardData.getData("text"), window.location.origin);
    if (!profilePath) return;

    event.preventDefault();
    setQuery("");
    setMenuOpen(false);
    navigate(profilePath);
  }

  const items = [
    <form key="search" onSubmit={handleSearch}>
      <input
        type="search"
        placeholder="Search..."
        aria-label="Search creators and videos"
        value={query}
        onPaste={handleSearchPaste}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>,
    ...navigationLinks.map(({ to, label }) => (
      <NavLink key={to} to={to} onClick={() => setMenuOpen(false)}>{label}</NavLink>
    )),
    <button
      key="theme"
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
    </button>,
  ].map((item, index) => <div key={item.key} className="nav-item" data-nav-index={index}>{item}</div>);

  return (
    <header className="site-header" data-video-page={Boolean(videoPage)}>
      <div
        className="nav-bar"
        ref={navRef}
        onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            menuButtonRef.current?.focus();
          }
        }}
      >
        <NavLink to="/" end className="nav-brand">
          <h1>Haystack</h1>
        </NavLink>

        <div className="buttons-bar">
          {items.slice(0, visibleCount)}
          <button
            ref={menuButtonRef}
            type="button"
            className="nav-overflow-toggle"
            data-needed={visibleCount < items.length}
            aria-label="More navigation options"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="nav-overflow-menu" id={menuId} ref={menuRef} inert={!menuOpen} data-open={menuOpen}>
            {items.slice(visibleCount)}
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
