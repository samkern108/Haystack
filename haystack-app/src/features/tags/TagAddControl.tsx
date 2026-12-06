import { useEffect, useId, useRef, useState } from "react";
import type { VideoTag } from "../../state/types";
import { hasQuotationMarks, hasTag, tagStyle } from "../../utils/taghelpers";
import "../videos/VideoTags.css";

interface TagAddControlProps {
  assignedTags: string[];
  allTags: VideoTag[];
  onAdd: (tagName: string) => void;
  addLabel?: string;
  inputLabel?: string;
}

export function TagAddControl({
  assignedTags, allTags, onAdd, addLabel = "Add a video tag", inputLabel = "New tag name",
}: TagAddControlProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsId = useId();

  useEffect(() => {
    if (isAdding) inputRef.current?.focus();
  }, [isAdding]);

  const search = query.trim().toLocaleLowerCase();
  const containsQuotes = hasQuotationMarks(query);
  const suggestions = search && !containsQuotes ? allTags
    .filter((tag) => !hasQuotationMarks(tag.name) && tag.name.toLocaleLowerCase().includes(search) && !hasTag(assignedTags, tag.name))
    .sort((a, b) => a.name.localeCompare(b.name)) : [];

  function commitTag(value?: string) {
    const tagName = (value ?? inputRef.current?.value ?? "").trim();

    if (tagName && !hasQuotationMarks(tagName) && !hasTag(assignedTags, tagName)) onAdd(tagName);

    // Clear synchronously so Enter followed by blur can't add twice.
    if (inputRef.current) inputRef.current.value = "";

    setQuery("");
    setActiveSuggestion(-1);
    setIsAdding(false);
  }

  function cancelTag() {
    if (inputRef.current) inputRef.current.value = "";
    setQuery("");
    setActiveSuggestion(-1);
    setIsAdding(false);
  }

  return isAdding ? (
    <div className="video-tag-editor">
      <input
        ref={inputRef}
        className="video-tag-input video-tag-autocomplete"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={suggestions.length > 0}
        aria-invalid={containsQuotes}
        aria-controls={suggestionsId}
        aria-activedescendant={activeSuggestion >= 0 ? `${suggestionsId}-${activeSuggestion}` : undefined}
        value={query}
        onChange={(event) => {
          event.target.setCustomValidity(hasQuotationMarks(event.target.value) ? "Tag names cannot contain quotation marks." : "");
          setQuery(event.target.value);
          setActiveSuggestion(-1);
        }}
        autoComplete="off"
        placeholder="Tag name…"
        aria-label={inputLabel}
        onKeyDown={(event) => {
          if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestions.length > 0) {
            event.preventDefault();
            setActiveSuggestion((index) => event.key === "ArrowDown"
              ? (index + 1) % suggestions.length
              : (index <= 0 ? suggestions.length : index) - 1);
          }
          if (event.key === "Enter") {
            event.preventDefault();
            if (event.currentTarget.reportValidity()) commitTag(suggestions[activeSuggestion]?.name);
          }
          if (event.key === "Escape") cancelTag();
        }}
        onBlur={() => commitTag()}
      />
      {suggestions.length > 0 && (
        <div id={suggestionsId} className="video-tag-suggestions" role="listbox" aria-label="Suggested tags">
          {suggestions.map((tag, index) => (
            <button
              key={tag.name}
              id={`${suggestionsId}-${index}`}
              type="button"
              role="option"
              aria-selected={index === activeSuggestion}
              className="video-tag-suggestion"
              style={tag.isCollection ? { ...tagStyle(tag), backgroundColor: undefined, color: undefined } : undefined}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => commitTag(tag.name)}
              tabIndex={-1}
            >
              {tag.emoji && `${tag.emoji} `}{tag.name}
            </button>
          ))}
        </div>
      )}
    </div>
  ) : (
    <button
      type="button"
      className="video-tag-add"
      aria-label={addLabel}
      title={addLabel}
      onClick={() => setIsAdding(true)}
    >
      +
    </button>
  );
}
