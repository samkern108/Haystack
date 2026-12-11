import '../creators/CreatorRow.css'
import type { CreatorState } from "../../state/state";

export function CreatorAvatar({
  url,
  name,
  creatorState,
}: {
  url: string;
  name: string;
  creatorState: CreatorState;
}) {
  const action = creatorState.doNotShow ? "donotshow"
    : creatorState.favorite ? "recommend"
    : creatorState.followed ? "follow"
    : undefined;
  const secondaryAction = action === "donotshow" && creatorState.favorite ? "recommend"
    : action !== "follow" && creatorState.followed ? "follow"
    : undefined;

  return (
    <span
      className="creator-avatar"
      data-creator-action={action}
      data-creator-secondary-action={secondaryAction}
    >
      <img
        src={url}
        alt={name}
        loading="lazy"
        onLoad={() => {
          navigator.serviceWorker?.controller?.postMessage({
            type: "AVATAR_LOADED",
            url,
          });
        }}
      />
    </span>
  );
}
