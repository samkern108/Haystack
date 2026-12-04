import { useId, useState } from "react";
import type { Action } from "../../state/state";
import type { VideoTag } from "../../state/types";
import { hasTag } from "../../utils/taghelpers";
import "../videos/VideoTags.css";

interface CreatorTagFormProps {
  creatorId: string;
  assignedTags: string[];
  allTags: VideoTag[];
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function CreatorTagForm({ creatorId, assignedTags, allTags, dispatch }: CreatorTagFormProps) {
  const [name, setName] = useState("");
  const suggestionsId = useId();
  const canAdd = Boolean(name.trim()) && !hasTag(assignedTags, name);

  return (
    <form className="creator-tag-add-form" onSubmit={(event) => {
      event.preventDefault();
      if (!canAdd) return;
      dispatch({ type: "ADD_CREATOR_TAG", creatorId, tagName: name.trim() });
      setName("");
    }}>
      <input
        className="video-tag-input video-tag-autocomplete"
        aria-label="Add a creator tag"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Escape") setName(""); }}
        list={suggestionsId}
        placeholder="Add tag…"
      />
      <datalist id={suggestionsId}>
        {allTags.filter((tag) => !hasTag(assignedTags, tag.name)).map((tag) => (
          <option key={tag.name} value={tag.name}>{tag.emoji && `${tag.emoji} `}{tag.name}</option>
        ))}
      </datalist>
    </form>
  );
}
