const PROFILE_KEY = "dagong-practice-profile";

function validProfile(value: string | null) {
  return Boolean(value && /^[a-z0-9-]{20,}$/i.test(value));
}

/**
 * A profile link is intentionally stored in the browser after its first use.
 * This lets the owner open the same private link on another device without
 * exposing their practice history to ordinary visitors.
 */
export function deviceProfile(storageKey: string) {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const sharedProfile = hash.get("profile");

  if (validProfile(sharedProfile)) {
    window.localStorage.setItem(PROFILE_KEY, sharedProfile!);
    window.localStorage.setItem(storageKey, sharedProfile!);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    return sharedProfile!;
  }

  const savedProfile = window.localStorage.getItem(PROFILE_KEY);
  if (validProfile(savedProfile)) return savedProfile!;

  const previousDevice = window.localStorage.getItem(storageKey);
  if (validProfile(previousDevice)) {
    window.localStorage.setItem(PROFILE_KEY, previousDevice!);
    return previousDevice!;
  }

  const profile = crypto.randomUUID();
  window.localStorage.setItem(PROFILE_KEY, profile);
  window.localStorage.setItem(storageKey, profile);
  return profile;
}
