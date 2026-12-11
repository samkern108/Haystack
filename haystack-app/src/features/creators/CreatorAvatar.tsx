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

  return (
    <img
      src={url}
      alt={name}
      className="creator-avatar"
      data-creator-action={action}
      loading="lazy"
      onLoad={() => {
        navigator.serviceWorker?.controller?.postMessage({
          type: "AVATAR_LOADED",
          url,
        });
      }}
    />
  );
}
