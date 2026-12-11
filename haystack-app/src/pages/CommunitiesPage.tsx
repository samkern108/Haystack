import { CreatorActionsPopover } from "../features/creators/CreatorActionsPopover";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CreatorAvatar } from "../features/creators/CreatorAvatar";
import { AppRoutes } from "../features/nav/routes";
import { getCreatorState, getCommunityCreatorIds, type Action, type AppState, type Community } from "../state/state";
import { AllCreators } from "../state/types";
import { hasTag, sameTag } from "../utils/taghelpers";
import "./CommunitiesPage.css";

interface CommunitiesPageProps {
  state: AppState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

const catalogCreators = Object.values(AllCreators).sort((a, b) => a.name.localeCompare(b.name));

export function CommunitiesPage({ state, dispatch }: CommunitiesPageProps) {
  const { communityId } = useParams<{ communityId: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const communities = state.communities ?? [];
  const duplicate = communities.some((community) => sameTag(community.name, name));

  function createCommunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || duplicate) return;

    const id = crypto.randomUUID();
    dispatch({ type: "CREATE_COMMUNITY", id, name: trimmed });
    setName("");
    navigate(AppRoutes.community(id));
  }

  if (communityId !== undefined) {
    const community = communities.find(({ id }) => id === communityId);
    return (
      <main className="communities-page">
        <Link to={AppRoutes.COMMUNITIES}>← All communities</Link>
        {community ? (
          <CommunityDetail key={community.id} community={community} state={state} dispatch={dispatch} />
        ) : <h1>Community not found</h1>}
      </main>
    );
  }

  return (
    <main className="communities-page">
      <h1>Communities</h1>
      <form className="community-form" onSubmit={createCommunity}>
        <label>
          Community name
          <input required value={name} aria-invalid={duplicate} onChange={(event) => setName(event.target.value)} />
        </label>
        <button type="submit" disabled={!name.trim() || duplicate}>Create community</button>
      </form>
      {duplicate && <p role="alert">A community with this name already exists.</p>}

      {communities.length ? (
        <ul className="community-directory">
          {[...communities].sort((a, b) => a.name.localeCompare(b.name)).map((community) => {
            const count = getCommunityCreatorIds(state, community).length;
            return (
              <li key={community.id}>
                <Link to={AppRoutes.community(community.id)}>
                  <strong>{community.name}</strong>
                  <span>{count === 1 ? "1 creator" : `${count} creators`}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <p>No communities yet.</p>}
    </main>
  );
}

function CommunityDetail({ community, state, dispatch }: CommunitiesPageProps & { community: Community }) {
  const members = getCommunityCreatorIds(state, community);
  const creatorIds = new Set(members);
  const tagNames = new Set(community.tagNames);
  const { allTags } = state.videoTagState;
  const availableCreators = catalogCreators
    .filter(({ ucid }) => !creatorIds.has(ucid))
    .map(({ ucid, name, handle }) => ({ value: ucid, label: `${name} (${handle})` }));
  const availableTags = Object.keys(allTags)
    .filter((name) => !tagNames.has(name) && name !== community.sourceTag)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ value: name, label: name }));

  return (
    <>
      <h1>{community.name}</h1>
      <section aria-labelledby="community-creators">
        <h2 id="community-creators">Creators</h2>
        {community.sourceTag && <p>Includes creators tagged <Link to={AppRoutes.tag(community.sourceTag)}>{community.sourceTag}</Link>.</p>}
        <CommunityPicker
          label="Creator"
          actionLabel="Add creator"
          options={availableCreators}
          onAdd={(creatorId) => dispatch({ type: "SET_COMMUNITY_CREATOR", communityId: community.id, creatorId, included: true })}
        />
        {members.length ? (
          <ul className="community-members">
            {members.map((creatorId) => {
              const creator = Object.hasOwn(AllCreators, creatorId) ? AllCreators[creatorId] : undefined;
              const tagged = community.sourceTag && hasTag(state.creatorStates[creatorId]?.tags ?? [], community.sourceTag);
              return (
                <li key={creatorId}>
                  {creator ? (
                    <CreatorActionsPopover creatorId={creatorId} creatorName={creator.name} creatorState={getCreatorState(state, creatorId)} dispatch={dispatch}>
                      <Link to={AppRoutes.creator(creatorId)}>
                        <CreatorAvatar url={creator.avatar.url} name="" creatorState={getCreatorState(state, creatorId)} />
                        {creator.name}
                      </Link>
                    </CreatorActionsPopover>
                  ) : <span>Unavailable creator ({creatorId})</span>}
                  {community.creatorIds.includes(creatorId) ? <button
                    type="button"
                    aria-label={tagged ? `Remove manual membership for ${creator?.name ?? creatorId}` : `Remove ${creator?.name ?? creatorId} from ${community.name}`}
                    onClick={() => dispatch({ type: "SET_COMMUNITY_CREATOR", communityId: community.id, creatorId, included: false })}
                  >{tagged ? "Remove manual membership" : "Remove"}</button> : <span>Tagged</span>}
                </li>
              );
            })}
          </ul>
        ) : <p>No creators in this community yet.</p>}
      </section>

      <section aria-labelledby="community-tags">
        <h2 id="community-tags">Related tags</h2>
        <CommunityPicker
          label="Tag"
          actionLabel="Link tag"
          options={availableTags}
          onAdd={(tagName) => dispatch({ type: "SET_COMMUNITY_TAG", communityId: community.id, tagName, included: true })}
        />
        {community.tagNames.length ? (
          <ul className="community-members">
            {community.tagNames.map((tagName) => (
              <li key={tagName}>
                <Link to={AppRoutes.tag(tagName)}>{tagName}</Link>
                <button
                  type="button"
                  aria-label={`Unlink ${tagName} from ${community.name}`}
                  onClick={() => dispatch({ type: "SET_COMMUNITY_TAG", communityId: community.id, tagName, included: false })}
                >Unlink</button>
              </li>
            ))}
          </ul>
        ) : <p>No related tags yet.</p>}
      </section>
    </>
  );
}

interface CommunityPickerProps {
  label: string;
  actionLabel: string;
  options: { value: string; label: string }[];
  onAdd: (value: string) => void;
}

function CommunityPicker({ label, actionLabel, options, onAdd }: CommunityPickerProps) {
  const [selection, setSelection] = useState("");
  const selected = options.some(({ value }) => value === selection) ? selection : "";

  return (
    <form className="community-form" onSubmit={(event) => {
      event.preventDefault();
      if (!selected) return;
      onAdd(selected);
      setSelection("");
    }}>
      <label>
        {label}
        <select value={selected} onChange={(event) => setSelection(event.target.value)} disabled={options.length === 0} required>
          <option value="">{options.length ? `Choose a ${label.toLowerCase()}` : `No available ${label.toLowerCase()}s`}</option>
          {options.map(({ value, label: optionLabel }) => <option key={value} value={value}>{optionLabel}</option>)}
        </select>
      </label>
      <button type="submit" disabled={!selected}>{actionLabel}</button>
    </form>
  );
}
