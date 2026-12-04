import { initialState, type AppState } from "../state/state";

const STORAGE_KEY = "creator-video-state";
const PROFILE_ID_KEY = "haystack-profile-id";

export function getOrCreateProfileId(): string {
  const newId = crypto.randomUUID();
  try {
    const savedId = localStorage.getItem(PROFILE_ID_KEY);
    if (savedId) return savedId;

    localStorage.setItem(PROFILE_ID_KEY, newId);
  } catch (err) {
    console.error("Failed to access profile storage", err);
  }

  return newId;
}

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const savedState = JSON.parse(raw) as AppState | null;
    if (!savedState) return null;

    const creatorStates = { ...savedState.creatorStates };
    for (const [creatorId, defaults] of Object.entries(initialState.creatorStates)) {
      const savedCreator = creatorStates[creatorId];
      creatorStates[creatorId] = {
        ...defaults,
        ...savedCreator,
        videoStates: { ...defaults.videoStates, ...savedCreator?.videoStates },
      };
    }
    return { ...savedState, creatorStates };
  } catch (err) {
    console.error("Failed to load state", err);
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(state)
    );
  } catch (err) {
    console.error("Failed to save state", err);
  }
}
