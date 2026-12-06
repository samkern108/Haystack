import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { CollectionList, getCollections } from "../features/collections/CollectionList";
import { AppRoutes } from "../features/nav/routes";
import { VideoGrid } from "../features/videos/VideoGrid";
import { getPlaylistState, type Action, type AppState } from "../state/state";
import { hasQuotationMarks, hasTag } from "../utils/taghelpers";
import "./UserProfilePage.css";

interface UserProfilePageProps {
  localProfileId: string;
  state: AppState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function UserProfilePage({ localProfileId, state, dispatch }: UserProfilePageProps) {
  const { userId } = useParams<{ userId: string }>();

  if (userId !== localProfileId) {
    return (
      <main id="profile-page" className="profile-page">
        <h1>Profile not found</h1>
        <Link to={AppRoutes.profile(localProfileId)}>Open your profile</Link>
      </main>
    );
  }

  const lovedVideos = getPlaylistState(state, "love").videoIds ?? [];
  const collections = getCollections(state);

  return (
    <main id="profile-page" className="profile-page">
      <header id="profile-header">
        <h1>Your profile</h1>
        <p>Account ID: {localProfileId}</p>
      </header>

      <section aria-labelledby="profile-collections-heading">
        <h2 id="profile-collections-heading">Collections</h2>
        <NewCollectionForm tagNames={Object.keys(state.videoTagState.allTags)} dispatch={dispatch} />
        {collections.length ? (
          <CollectionList
            collections={collections}
            state={state}
            renderPreview={(videoIds) => (
              <VideoGrid state={state} dispatch={dispatch} videoIds={videoIds} displayCreator thumbnailOnly maxColumns={3} maxRows={1} />
            )}
          />
        ) : <p>No collections yet.</p>}
      </section>

      <section aria-labelledby="profile-loved-heading">
        <h2 id="profile-loved-heading">Loved videos</h2>
        {lovedVideos.length ? (
          <VideoGrid
            state={state}
            dispatch={dispatch}
            videoIds={lovedVideos}
            displayCreator
            thumbnailOnly
            maxColumns={3}
            maxRows={Math.ceil(lovedVideos.length / 3)}
          />
        ) : <p>No loved videos yet.</p>}
      </section>
    </main>
  );
}

function NewCollectionForm({ tagNames, dispatch }: { tagNames: string[]; dispatch: UserProfilePageProps["dispatch"] }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#527485");
  const [isCreating, setIsCreating] = useState(false);
  const duplicate = hasTag(tagNames, name);
  const containsQuotes = hasQuotationMarks(name);
  const canCreate = Boolean(name.trim()) && !duplicate && !containsQuotes;

  function createCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCreate) return;
    dispatch({ type: "CREATE_COLLECTION", name: name.trim(), color });
    setName("");
    setIsCreating(false);
  }

  if (!isCreating) {
    return <button type="button" onClick={() => setIsCreating(true)}>New collection</button>;
  }

  return (
    <form className="new-collection-form" onSubmit={createCollection}>
      <label>
        Collection name
        <input autoFocus required value={name} onChange={(event) => setName(event.target.value)} aria-invalid={duplicate || containsQuotes} />
      </label>
      <label>
        Color
        <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
      </label>
      <button type="submit" disabled={!canCreate}>Create collection</button>
      <button type="button" onClick={() => setIsCreating(false)}>Cancel</button>
      {(containsQuotes || duplicate) && (
        <p role="alert">{containsQuotes ? "Tag names cannot contain quotation marks." : "A tag with this name already exists."}</p>
      )}
    </form>
  );
}
