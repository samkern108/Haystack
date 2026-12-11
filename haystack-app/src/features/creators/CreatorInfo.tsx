import { CreatorActionsPopover } from "./CreatorActionsPopover";
import { CreatorAvatar } from "./CreatorAvatar";
import type { Action, CreatorState } from "../../state/state";
import type { Creator } from "../../state/types";
import { getChannelURL } from "../../utils/creatorhelpers";
import "./CreatorRow.css";

interface CreatorInfoProps {
  creator: Creator;
  creatorState: CreatorState;
  dispatch: React.ActionDispatch<[action: Action]>;
}

export function CreatorInfo({ creator, creatorState, dispatch }: CreatorInfoProps) {
  return (
    <div className="creator-info">
      <CreatorActionsPopover creatorId={creator.ucid} creatorName={creator.name} creatorState={creatorState} dispatch={dispatch}>
        <a className="creator-info-link" href={getChannelURL(creator.ucid)} target="_blank" rel="noreferrer">
          <CreatorAvatar url={creator.avatar.url} name="" creatorState={creatorState} />
          <h2>{creator.name}</h2>
        </a>
      </CreatorActionsPopover>
    </div>
  );
}
