const STORAGE_KEY = "voltra.blynk.device-token";
const CHANGE_EVENT = "voltra:blynk-token-change";

export function readBlynkToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(STORAGE_KEY)?.trim() || "";
  } catch {
    return "";
  }
}

export function saveBlynkToken(value: string): void {
  if (typeof window === "undefined") return;
  const token = value.trim();
  if (!token) throw new Error("Enter a Blynk device auth token before saving.");
  try {
    window.localStorage.setItem(STORAGE_KEY, token);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    throw new Error("This device blocked local storage, so the Blynk token could not be saved.");
  }
}

export function clearBlynkToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    throw new Error("This device blocked local storage, so the Blynk token could not be removed.");
  }
}

export function maskedBlynkToken(token: string): string {
  if (!token) return "";
  if (token.length < 10) return "••••••••";
  return `${token.slice(0, 4)}••••••••${token.slice(-4)}`;
}

const SERVER_KEY = "voltra.blynk.server";
export function readBlynkServer(): string {
  if (typeof window === "undefined") return "https://blynk.cloud";
  return window.localStorage.getItem(SERVER_KEY) || "https://blynk.cloud";
}
export function saveBlynkServer(value: string): void {
  const url = new URL(value.trim() || "https://blynk.cloud");
  if (
    url.protocol !== "https:" ||
    !/^(?:[a-z0-9-]+\.)?blynk\.cloud$/.test(url.hostname) ||
    url.username ||
    url.password ||
    url.port ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  ) {
    throw new Error(
      "Use the HTTPS Blynk server from your console, such as https://blr1.blynk.cloud.",
    );
  }
  window.localStorage.setItem(SERVER_KEY, url.origin);
}
