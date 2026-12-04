import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import type { AppState } from "../../state/state";
import type { VideoTag } from "../../state/types";
import { getVideoIdsForTag } from "../../utils/videohelpers";
import { AppRoutes } from "../nav/routes";
import "../../pages/CollectionsPage.css";

export function getCollections(state: AppState): VideoTag[] {
  return Object.values(state.videoTagState.allTags)
    .filter((tag) => tag.isCollection)
    .sort((a, b) => a.name.localeCompare(b.name));
}

interface CollectionListProps {
  collections: VideoTag[];
  state: AppState;
  renderPreview?: (videoIds: [creatorId: string, videoId: string][]) => ReactNode;
}

export function CollectionList({ collections, state, renderPreview }: CollectionListProps) {
  return (
    <ul className="collection-list">
      {collections.map((tag) => {
        const videoIds = getVideoIdsForTag(tag.name, state.videoTagState, state.creatorStates);
        const count = videoIds.length;
        const videoCount = count === 1 ? "1 video" : `${count} videos`;
        return (
          <li key={tag.name}>
            <Link className="collection-card" style={{ "--collection-color": tag.color } as CSSProperties} to={`${AppRoutes.COLLECTIONS}?tag=${encodeURIComponent(tag.name)}`}>
              <strong>{tag.emoji} {tag.name}</strong>
              <span>{renderPreview && count > 0 ? `View all ${videoCount}` : videoCount}</span>
            </Link>
            {count > 0 && renderPreview?.(videoIds)}
          </li>
        );
      })}
    </ul>
  );
}
