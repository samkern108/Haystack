import { CreatorActionsPopover } from "./CreatorActionsPopover";
import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { getCreatorState, getSimilarCreatorIds, getSimilarCreatorReason, type Action, type AppState } from "../../state/state";
import { AllCreators } from "../../state/types";
import { AppRoutes } from "../nav/routes";
import { CreatorAvatar } from "./CreatorAvatar";
import { similarityReasons } from "./similarityReasons";
import "../videos/VideoTags.css";

interface SimilarCreatorsProps {
  creatorId: string;
  state: AppState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

const catalogCreators = Object.values(AllCreators).sort((a, b) => a.name.localeCompare(b.name));

export function SimilarCreators({ creatorId, state, dispatch }: SimilarCreatorsProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const suggestionsId = useId();
  const linkedIds = new Set(getSimilarCreatorIds(state, creatorId));
  const linkedCreators = catalogCreators.filter((creator) => linkedIds.has(creator.ucid));
  const available = catalogCreators.filter((creator) => creator.ucid !== creatorId && !linkedIds.has(creator.ucid));
  const options = available.map(({ ucid, name, handle, avatar }) => ({ ucid, name, handle, avatar, label: `${name} (${handle})` }));
  const search = query.trim().toLocaleLowerCase();
  const suggestions = search ? options.filter(({ label }) => label.toLocaleLowerCase().includes(search)) : [];
  const activeSuggestion = suggestions[activeIndex];
  const activeOptionId = activeSuggestion ? `${suggestionsId}-${activeSuggestion.ucid}` : undefined;

  useEffect(() => {
    if (activeOptionId) document.getElementById(activeOptionId)?.scrollIntoView({ block: "nearest" });
  }, [activeOptionId]);

  function closeInput() {
    setIsAdding(false);
    setQuery("");
    setActiveIndex(-1);
  }

  function addCreator(similarCreatorId: string) {
    dispatch({ type: "SET_SIMILAR_CREATOR", creatorId, similarCreatorId, included: true });
    closeInput();
  }

  function addExactMatch(value: string) {
    const text = value.trim().toLocaleLowerCase();
    if (!text) return;

    const matches = options.filter(({ label, name, handle }) =>
      [label, name, handle, handle.replace(/^@/, "")].some((candidate) => candidate.toLocaleLowerCase() === text)
    );
    if (matches.length === 1) addCreator(matches[0].ucid);
  }

  return (
    <section className="similar-creators" aria-labelledby="similar-creators-heading">
      <h2 id="similar-creators-heading">Similar Creators</h2>

      <ul className="similar-creators-list">
        {linkedCreators.map(({ ucid, name, avatar }) => {
          const creatorState = getCreatorState(state, ucid);
          const reasonId = getSimilarCreatorReason(state, creatorId, ucid);
          const reason = similarityReasons.find(({ id }) => id === reasonId);
          return (
            <li key={ucid}>
              <CreatorActionsPopover creatorId={ucid} creatorName={name} creatorState={creatorState} dispatch={dispatch}>
                <Link to={AppRoutes.creator(ucid)}>
                  <CreatorAvatar url={avatar.url} name="" creatorState={creatorState} />
                  {name}
                </Link>
              </CreatorActionsPopover>
              <div className="similar-creator-link-controls">
                <span className="similar-creator-reason" title={reason?.label ?? "Set similarity reason"}>
                  <span aria-hidden="true">{reason?.emoji ?? "⌄"}</span>
                  <select
                    aria-label={`Why is ${name} similar?`}
                    value={reason?.id ?? ""}
                    onChange={(event) => {
                      const selected = similarityReasons.find(({ id }) => id === event.target.value);
                      dispatch({ type: "SET_SIMILAR_CREATOR_REASON", creatorId, similarCreatorId: ucid, reason: selected?.id });
                    }}
                  >
                    <option value="">&lt;nothing&gt;</option>
                    {similarityReasons.map(({ id, label, emoji }) => <option key={id} value={id}>{emoji} {label}</option>)}
                  </select>
                </span>
                <button
                  type="button"
                  className="similar-creator-remove"
                  aria-label={`Unlink ${name} as a similar creator`}
                  title="Unlink similar creator"
                  onClick={() => dispatch({ type: "SET_SIMILAR_CREATOR", creatorId, similarCreatorId: ucid, included: false })}
                >×</button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="similar-creator-form">
        {isAdding ? (
          <form onSubmit={(event) => {
            event.preventDefault();
            if (activeSuggestion) addCreator(activeSuggestion.ucid);
            else addExactMatch(query);
          }}>
            <input
              autoFocus
              className="video-tag-input"
              aria-label="Similar creator name or handle"
              placeholder="Creator name or handle…"
              autoComplete="off"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={suggestions.length > 0}
              aria-controls={suggestions.length > 0 ? suggestionsId : undefined}
              aria-activedescendant={activeOptionId}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(-1);
              }}
              onBlur={closeInput}
              onKeyDown={(event) => {
                if (event.key === "Escape") closeInput();
                if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestions.length > 0) {
                  event.preventDefault();
                  setActiveIndex((index) => event.key === "ArrowDown"
                    ? (index + 1) % suggestions.length
                    : (index <= 0 ? suggestions.length : index) - 1);
                }
              }}
            />
            {suggestions.length > 0 && (
              <div id={suggestionsId} className="similar-creator-suggestions" role="listbox" aria-label="Suggested creators">
                {suggestions.map(({ ucid, name, handle, avatar }) => (
                  <button
                    key={ucid}
                    id={`${suggestionsId}-${ucid}`}
                    type="button"
                    role="option"
                    aria-selected={activeSuggestion?.ucid === ucid}
                    tabIndex={-1}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => addCreator(ucid)}
                  >
                    <CreatorAvatar url={avatar.url} name="" creatorState={getCreatorState(state, ucid)} />
                    <span>{name} <small>{handle}</small></span>
                  </button>
                ))}
              </div>
            )}
          </form>
        ) : (
          <button
            type="button"
            className="video-tag-add"
            aria-label="Add similar creator"
            title="Add similar creator"
            disabled={available.length === 0}
            onClick={() => setIsAdding(true)}
          >+</button>
        )}
      </div>
    </section>
  );
}
