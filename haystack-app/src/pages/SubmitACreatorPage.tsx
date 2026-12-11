import "./styles/SubmitACreatorPage.css";
import "../features/ui/styles/LinedPaper.scss";
import { useState } from "react";
import { TagAddControl } from "../features/tags/TagAddControl";
import type { VideoTag } from "../state/types";
import { hasTag, sameTag, tagStyle } from "../utils/taghelpers";


export function SubmitACreatorPage({ allTags }: { allTags: VideoTag[] }) {

  const [youtubeHandle, setYoutubeHandle] = useState("");
  const [genreTags, setGenreTags] = useState<string[]>([]);
  const [tagSearch, setTagSearch] = useState("");
  const availableTags = allTags
    .filter((tag) => !tag.isCollection && !hasTag(genreTags, tag.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const tagQuery = tagSearch.trim().toLocaleLowerCase();
  const visibleTags = availableTags.filter((tag) => tag.name.toLocaleLowerCase().includes(tagQuery));

  function applyGenreTag(name: string) {
    if (allTags.some((tag) => tag.isCollection && sameTag(tag.name, name))) return;
    setGenreTags((tags) => hasTag(tags, name) ? tags : [...tags, name]);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    console.log("Submitted creator:", youtubeHandle, genreTags);

    // TODO: Send this to backend later
    setYoutubeHandle("");
    setGenreTags([]);
    setTagSearch("");
  }

  return (
    <div className="submit-creator-page">
      
      <h1>Submit a Creator</h1>
      <div className="lined-paper relative">
        <p><strong>Add your favorite creators to Haystack!</strong></p>
        <p>
          During <strong>Phase One</strong>, we've given this website to friends and colleagues whose taste
          and judgment we trust. Help us make connections between great creators and passionate viewers!
          <strong> Please only submit creators consistent with our guidelines (below)!</strong></p>
      </div>

      <h1>Which creators should you add?</h1>

      <section className="submit-creator-guidelines">
        <div className="lined-paper relative">
          <p>
            Since YouTube content is varied and overlapping, we are conflicted on where to draw this line.
            Here's what we've landed on, as a general rule:
          </p>
          <p><strong>Add creators who are contributing new ideas, or packaging ideas in valuable ways.</strong></p>
        </div>
      </section>

      <section className="submit-creator-panel">
        <h2>Submission Form</h2>
        <form onSubmit={handleSubmit}>
          <div className="submit-creator-field">
            <label htmlFor="youtube-handle">
              YouTube Channel URL
            </label>

            <input
              id="youtube-handle"
              name="youtube-handle"
              type="text"
              placeholder="@creatorname"
              value={youtubeHandle}
              onChange={(e) => setYoutubeHandle(e.target.value)}
              required
            />
          </div>

          <fieldset>
            <legend>How would you describe this creator's content?</legend>

            <label>
              <input type="radio" name="strengths" value="original-ideas" />
              Presents original ideas.
            </label>

            <label>
              <input type="radio" name="strengths" value="original-presentation" />
              Presents existing ideas in original ways.
            </label>

            <label>
              <input type="radio" name="strengths" value="polished" />
              Presents existing ideas in a polished, engaging format.
            </label>
          </fieldset>

          <fieldset>
            <legend>Why do you value this creator's content?</legend>

            <label>
              <input type="radio" name="strengths" value="original-ideas" />
              They have high-end audio, visuals, performance, and writing.
            </label>

            <label>
              <input type="radio" name="strengths" value="original-presentation" />
              Audio, visuals, performance, or writing is lacking, but one aspect is of such
              outstanding quality as to outweigh any deficits.
            </label>
          </fieldset>

          <fieldset>
            <legend>To the best of your knowledge…</legend>

            <label>
              <input type="checkbox" name="criteria" value="no-ai" />
              Creator does not use generative AI to produce their scripts, VO,
              music, or visuals.
            </label>

            <label>
              <input type="checkbox" name="criteria" value="not-bandwagoning" />
              Creator's content is not primarily driven by bandwagoning,
              controversy-chasing, or sensationalism.
            </label>

            <label>
              <input type="checkbox" name="criteria" value="no-grifting" />
              Creator does not engage in grifting or misleading their audience.
            </label>

            <label>
              <input type="checkbox" name="criteria" value="no-harassment" />
              Creator has no pattern of inciting harassment against marginalized groups.
            </label>
          </fieldset>

          <div className="submit-creator-field">
            <label htmlFor="why">
              What do you like about this creator?
            </label>

            <textarea
              id="why"
              name="why"
              rows={5}
              placeholder="Tell us why you enjoy their work and why you think they belong on Haystack."
            />
          </div>

          <div className="submit-creator-field" role="group" aria-labelledby="creator-genre-tags-label">
            <p className="submit-creator-field-label" id="creator-genre-tags-label">
              What genre/style tags would you apply to this creator?
            </p>

            <h3 className="submit-creator-tag-heading" id="applied-genre-tags-label">Applied tags</h3>
            <div className="video-tags" role="group" aria-labelledby="applied-genre-tags-label">
              {genreTags.length === 0 && <p className="submit-creator-tag-empty">No tags applied</p>}
              {genreTags.map((name) => {
                const tag = allTags.find((tag) => sameTag(tag.name, name));
                return (
                  <span key={name} className="video-tag video-tag-chip" style={tagStyle(tag)}>
                    {tag?.emoji && `${tag.emoji} `}{tag?.name ?? name}
                    <button
                      type="button"
                      className="video-tag-remove"
                      aria-label={`Remove genre/style tag ${name}`}
                      onClick={() => setGenreTags((tags) => tags.filter((tagName) => !sameTag(tagName, name)))}
                    >×</button>
                  </span>
                );
              })}
            </div>

            <h3 className="submit-creator-tag-heading" id="all-genre-tags-label">All tags</h3>
            <input
              type="search"
              aria-label="Filter all tags"
              placeholder="Filter tags…"
              value={tagSearch}
              onChange={(event) => setTagSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
            />
            <div className="video-tags" role="group" aria-labelledby="all-genre-tags-label">
              {tagQuery && visibleTags.length === 0 && <p className="submit-creator-tag-empty">No matching tags</p>}
              {visibleTags.map((tag) => (
                <button
                  key={tag.name}
                  type="button"
                  className="video-tag submit-creator-tag-option"
                  style={tagStyle(tag)}
                  onClick={() => applyGenreTag(tag.name)}
                >
                  {tag.emoji && `${tag.emoji} `}{tag.name}
                </button>
              ))}
              <TagAddControl
                assignedTags={genreTags}
                allTags={availableTags}
                addLabel="Add a genre/style tag"
                inputLabel="Genre/style tag name"
                onAdd={applyGenreTag}
              />
            </div>
          </div>

          <div className="submit-creator-field">
            <label htmlFor="keywords">
              Describe this creator in any other that come to mind!
            </label>
            (This will help us refine of our tagging strategy)

            <input
              id="keywords"
              name="keywords"
              type="text"
              placeholder="e.g. thoughtful, funny, deeply researched, cozy, optimistic"
            />
          </div>

          <button type="submit">
            Submit Creator
          </button>

        </form>
      </section>
    </div>
  );
};
