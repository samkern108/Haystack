import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CreatorAvatar } from "../features/creators/CreatorAvatar";
import { AppRoutes } from "../features/nav/routes";
import { AllCreators } from "../state/types";
import { searchCatalog } from "../utils/catalogSearch";
import "./SearchPage.css";

const catalog = Object.values(AllCreators);
const videoPageSize = 24;

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q")?.trim() ?? "";

  return (
    <main className="search-page">
      <h1>{query ? `Search results for “${query}”` : "Search"}</h1>
      {query ? <SearchResults key={query} query={query} /> : <p>Enter a creator name, handle, or video title in the search bar.</p>}
    </main>
  );
}

function SearchResults({ query }: { query: string }) {
  const { creators, videos } = useMemo(() => searchCatalog(catalog, query), [query]);
  const [visibleVideos, setVisibleVideos] = useState(videoPageSize);

  return (
    <>
      <section aria-labelledby="search-creators">
        <h2 id="search-creators">Creators ({creators.length})</h2>
        {creators.length ? (
          <ul className="search-creator-results">
            {creators.map((creator) => (
              <li key={creator.ucid}>
                <Link className="search-creator-result" to={AppRoutes.creator(creator.ucid)}>
                  <CreatorAvatar url={creator.avatar.url} name="" />
                  <div>
                    <strong>{creator.name}</strong>
                    <span>{creator.handle}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p>No matching creators.</p>}
      </section>

      <section aria-labelledby="search-videos">
        <h2 id="search-videos">Videos ({videos.length})</h2>
        {videos.length ? (
          <ul className="search-video-results">
            {videos.slice(0, visibleVideos).map(({ creator, video }) => (
              <li key={`${creator.ucid}/${video.video_id}`}>
                <Link className="search-video-result" to={AppRoutes.video(video.video_id, creator.ucid)}>
                  <img src={video.thumbnail_url} alt="" loading="lazy" />
                  <div className="search-video-caption">
                    <strong>{video.title || "Untitled video"}</strong>
                    <span>{creator.name}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p>No matching videos.</p>}
        {visibleVideos < videos.length && (
          <button type="button" onClick={() => setVisibleVideos((count) => count + videoPageSize)}>Show more videos</button>
        )}
      </section>
    </>
  );
}
