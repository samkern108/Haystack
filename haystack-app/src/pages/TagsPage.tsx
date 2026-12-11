import { EmojiPicker } from "../features/tags/EmojiPicker";
import { Link } from "react-router-dom";
import { AppRoutes } from "../features/nav/routes";
import { canSetTagParent, hasQuotationMarks, hasTag, sameTag, tagStyle } from "../utils/taghelpers";
import { useState, type ReactElement } from "react";
import { getVideoCountForTag, type Action, type AppState, type TagKind } from "../state/state";
import { AllCreators } from "../state/types";
import "./TagsPage.css";

type TagEditMode = "rename" | "merge" | "nest";

interface TagsPageProps {
  state: AppState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function TagsPage({ state, dispatch }: TagsPageProps) {
  const [query, setQuery] = useState("");
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [sort, setSort] = useState("name");
  const [editing, setEditing] = useState<{ source: string; mode: TagEditMode } | null>(null);
  const [target, setTarget] = useState("");
  const [message, setMessage] = useState("");
  const { allTags } = state.videoTagState;
  const taggedCreators = Object.keys(AllCreators)
    .map((id) => state.creatorStates[id]?.tags ?? [])
    .filter((tags) => tags.length > 0);
  const counts = Object.fromEntries(Object.keys(allTags).map((name) => [name, {
    videos: getVideoCountForTag(name, state.videoTagState, state.creatorStates),
    creators: taggedCreators.filter((tags) => hasTag(tags, name)).length,
  }]));
  const names = Object.keys(allTags).sort((a, b) => {
    const usage = sort === "most" ? counts[b].videos - counts[a].videos
      : sort === "least" ? counts[a].videos - counts[b].videos : 0;
    return usage || a.localeCompare(b);
  });
  const trimmed = target.trim();
  const containsQuotes = editing?.mode === "rename" && hasQuotationMarks(trimmed);
  const exists = names.some((name) => name !== editing?.source && sameTag(name, trimmed));
  const valid = editing && trimmed && !containsQuotes && trimmed !== editing.source && (editing.mode === "merge" ? exists : !exists);

  const parents = new Map(names.map((name) => {
    const parent = allTags[name].parentName;
    return [name, canSetTagParent(allTags, name, parent) ? parent : undefined] as const;
  }));
  const visible = new Set<string>();
  const search = query.trim().toLowerCase();
  for (const name of names) {
    if (!name.toLowerCase().includes(search)) continue;

    for (let current: string | undefined = name; current !== undefined && !visible.has(current); current = parents.get(current)) {
      visible.add(current);
    }
  }

  const childrenByParent = new Map<string | undefined, string[]>();
  for (const name of names) {
    if (!visible.has(name)) continue;
    const parent = parents.get(name);
    const children = childrenByParent.get(parent) ?? [];
    children.push(name);
    childrenByParent.set(parent, children);
  }

  function begin(source: string, mode: TagEditMode) {
    setConfirmRemove(null);
    setEditing({ source, mode });
    setTarget(mode === "rename" ? source : mode === "nest" ? parents.get(source) ?? "" : "");
    setMessage("");
  }

  function saveRename() {
    if (!editing || editing.mode !== "rename" || !valid) return;
    dispatch({ type: "RENAME_TAG", source: editing.source, target: trimmed });
    setMessage(`Renamed ${editing.source} to ${trimmed}.`);
    setEditing(null);
  }

  function renderTag(name: string): ReactElement {
    const children = childrenByParent.get(name) ?? [];
    const { videos, creators } = counts[name];
    const isCommunity = state.communities?.some((community) => community.sourceTag === name);
    return (
      <li key={name}>
        <div className="tag-management-row">
          <span className="tag-management-color" style={tagStyle(allTags[name])} />
          {editing?.source === name && editing.mode === "rename" ? (
            <input
              autoFocus
              aria-label={`New name for ${name}`}
              aria-invalid={containsQuotes || Boolean(trimmed !== name && exists)}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") { event.preventDefault(); saveRename(); }
                if (event.key === "Escape") setEditing(null);
              }}
            />
          ) : (
            <Link className="tag-management-name" to={AppRoutes.tag(name)}>
              {allTags[name].emoji && `${allTags[name].emoji} `}{name}
            </Link>
          )}
          <span>{videos} {videos === 1 ? "video" : "videos"} · {creators} {creators === 1 ? "creator" : "creators"}</span>
          <div className="tag-management-actions">
            <select
              aria-label={`Type for ${name}`}
              value={isCommunity ? "community" : allTags[name].isCollection ? "collection" : "neither"}
              onChange={(event) => {
                const kind = event.target.value as TagKind;
                dispatch({ type: "SET_TAG_KIND", tagName: name, kind, communityId: kind === "community" ? crypto.randomUUID() : undefined });
              }}
            >
              <option value="neither">Neither</option>
              <option value="collection">Collection</option>
              <option value="community">Community</option>
            </select>
            <EmojiPicker
              tagName={name}
              value={allTags[name].emoji}
              onChange={(emoji) => dispatch({ type: "SET_TAG_EMOJI", tagName: name, emoji })}
            />
            {editing?.source === name && editing.mode === "rename" ? (
              <>
                <button type="button" disabled={!valid} onClick={saveRename}>Save</button>
                <button type="button" onClick={() => setEditing(null)}>Cancel</button>
              </>
            ) : (
              <button type="button" onClick={() => begin(name, "rename")}>Rename</button>
            )}
            <button type="button" aria-label={`Nest ${name}`} disabled={names.length < 2} onClick={() => begin(name, "nest")}>Nest</button>
            <button type="button" disabled={names.length < 2} onClick={() => begin(name, "merge")}>Merge</button>
            <button type="button" onClick={() => {
              if (confirmRemove !== name) {
                setConfirmRemove(name);
                return;
              }
              dispatch({ type: "REMOVE_TAG", tagName: name });
              setConfirmRemove(null);
              if (editing?.source === name) setEditing(null);
              setMessage(`Removed ${name} from videos, creators, and saved filters.`);
            }}>
              {confirmRemove === name ? "Are you sure?" : "Delete"}
            </button>
            {confirmRemove === name && (
              <button type="button" onClick={() => setConfirmRemove(null)}>Cancel removal</button>
            )}
          </div>
        </div>
        {editing?.source === name && editing.mode === "rename" && (containsQuotes || (trimmed !== name && exists)) && (
          <p role="alert">{containsQuotes ? "Tag names cannot contain quotation marks." : "A tag with this name already exists. Use Merge to combine them."}</p>
        )}
        {editing?.source === name && editing.mode === "merge" && (
          <form onSubmit={(event) => {
            event.preventDefault();
            if (!valid) return;
            dispatch({ type: "MERGE_TAG", source: name, target: trimmed });
            setMessage(`Merged ${name} into ${trimmed}.`);
            setEditing(null);
          }}>
            <label>
              Merge into {" "}
              <select autoFocus value={target} onChange={(event) => setTarget(event.target.value)} required>
                <option value="">Choose a tag</option>
                {names.filter((other) => other !== name).map((other) => <option key={other} value={other}>{allTags[other].emoji && `${allTags[other].emoji} `}{other}</option>)}
              </select>
            </label>
            {editing.mode === "merge" && <p>This combines assignments into the selected tag and removes “{name}”. The selected tag keeps its color.</p>}
            <div className="tag-management-actions">
              <button type="submit" disabled={!valid}>Merge tags</button>
              <button type="button" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        )}
        {editing?.source === name && editing.mode === "nest" && (
          <form onSubmit={(event) => {
            event.preventDefault();
            const parentName = target || undefined;
            if (!canSetTagParent(allTags, name, parentName)) return;
            dispatch({ type: "SET_TAG_PARENT", tagName: name, parentName });
            setEditing(null);
            setMessage(parentName ? `Nested ${name} under ${parentName}.` : `Moved ${name} to the top level.`);
          }}>
            <label>
              Parent tag {" "}
              <select autoFocus value={target} onChange={(event) => setTarget(event.target.value)}>
                <option value="">Top level</option>
                {names.filter((candidate) => canSetTagParent(allTags, name, candidate)).map((candidate) => (
                  <option key={candidate} value={candidate}>{candidate}</option>
                ))}
              </select>
            </label>
            <div className="tag-management-actions">
              <button type="submit" disabled={(target || undefined) === parents.get(name)}>Save</button>
              <button type="button" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        )}
        {children.length > 0 && <ul className="tag-management-children">{children.map(renderTag)}</ul>}
      </li>
    );
  }

  return (
    <main className="tags-page">
      <h1>Tags</h1>
      <p>Rename tags or merge one into another. Changes apply to videos, creators, and saved filters. Choose an optional emoji for special tags such as awards.</p>
      <input aria-label="Search tags" placeholder="Search tags…" value={query} onChange={(event) => setQuery(event.target.value)} />
      <label className="tag-sort">
        Sort by {" "}
        <select value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="name">Name</option>
          <option value="most">Most used</option>
          <option value="least">Least used</option>
        </select>
      </label>
      <p role="status">{message}</p>
      {names.length === 0 && <p>No tags yet. Add tags to a video or creator to get started.</p>}
      {names.length > 0 && visible.size === 0 && <p>No matching tags.</p>}
      <ul>{(childrenByParent.get(undefined) ?? []).map(renderTag)}</ul>
    </main>
  );
}
