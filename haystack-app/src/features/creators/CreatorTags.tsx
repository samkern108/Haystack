import { Link } from "react-router-dom";
import { tagStyle } from "../../utils/taghelpers";
import { getTagByName, type Action, type AppState } from "../../state/state";
import { AppRoutes } from "../nav/routes";
import { TagAddControl } from "../tags/TagAddControl";

interface CreatorTagsProps {
  creatorId: string;
  state: AppState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function CreatorTags({ creatorId, state, dispatch }: CreatorTagsProps) {
  const tags = state.creatorStates[creatorId]?.tags ?? [];

  return (
    <section className="creator-page-tags" aria-label="Creator tags">
      <div className="video-tags">
        {tags.map((name) => {
          const tag = getTagByName(name, state.videoTagState);
          const tagName = tag?.name ?? name;
          return (
            <span key={name} className="video-tag video-tag-chip" style={tagStyle(tag)}>
              <Link className="creator-page-tag-link" to={AppRoutes.tag(tagName)}>
                {tag?.emoji && `${tag.emoji} `}{tagName}
              </Link>
              <button
                type="button"
                className="creator-page-tag-remove"
                aria-label={`Remove creator tag ${tagName}`}
                title={`Remove ${tagName}`}
                onClick={() => dispatch({ type: "REMOVE_CREATOR_TAG", creatorId, tagName: name })}
              >
                ×
              </button>
            </span>
          );
        })}
        <TagAddControl
          assignedTags={tags}
          allTags={Object.values(state.videoTagState.allTags)}
          addLabel="Add a creator tag"
          inputLabel="New creator tag name"
          onAdd={(tagName) => dispatch({ type: "ADD_CREATOR_TAG", creatorId, tagName })}
        />
      </div>
    </section>
  );
}
