import { hasTag, tagStyle } from "../../utils/taghelpers";
import { TagAddControl } from "../tags/TagAddControl";
import type { VideoTag } from "../../state/types";
import type { Action } from "../../state/state";

interface VideoTagsProps {
  videoId: string;
  tags: VideoTag[];
  allTags: VideoTag[];
  activeFilterTags?: string[];
  onToggleTagFilter?: (tagName: string) => void;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function VideoTags(props: VideoTagsProps) {
  return (
    <div className="video-tags">
      {props.tags.map((tag) => (
        <span
          key={tag.name}
          className="video-tag video-tag-chip"
          style={tagStyle(tag)}
        >
          {props.onToggleTagFilter ? (
            <button
              type="button"
              className="video-tag-filter"
              aria-pressed={hasTag(props.activeFilterTags ?? [], tag.name)}
              title={`${hasTag(props.activeFilterTags ?? [], tag.name) ? "Remove" : "Apply"} ${tag.name} filter`}
              onClick={() => props.onToggleTagFilter?.(tag.name)}
            >
              {tag.emoji && `${tag.emoji} `}{tag.name}
            </button>
          ) : <>{tag.emoji && `${tag.emoji} `}{tag.name}</>}
          <button
            type="button"
            className="video-tag-remove"
            aria-label={`Remove tag ${tag.name} (from this video, not from the creator)`}
            title="Remove from this video"
            onClick={() => props.dispatch({
              type: "UPDATE_TAGS_FOR_VIDEO",
              videoId: props.videoId,
              tagName: tag.name,
            })}
          >×</button>
        </span>
      ))}

      <TagAddControl
        assignedTags={props.tags.map(({ name }) => name)}
        allTags={props.allTags}
        onAdd={(tagName) => {
          props.dispatch({ type: "ADD_NEW_VIDEO_TAG", tagName });
          props.dispatch({ type: "UPDATE_TAGS_FOR_VIDEO", videoId: props.videoId, tagName });
        }}
      />
    </div>
  );
}
