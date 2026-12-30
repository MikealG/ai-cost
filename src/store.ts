import { defaultCatalog, initialBudget, initialQuick } from "./model.ts";
export const extension = !!globalThis.chrome?.runtime?.id;
export const defaults = {
  catalog: defaultCatalog,
  budget: initialBudget,
  quick: initialQuick,
  theme: "light",
};
export type State = typeof defaults;
type Key = keyof State;
const prefix = "ai-cost.v1.";
export async function read<K extends Key>(key: K): Promise<State[K]> {
  const id = prefix + key;
  const value = extension
    ? (await chrome.storage.local.get(id))[id]
    : JSON.parse(localStorage.getItem(id) ?? "null");
  return value ?? defaults[key];
}
export async function write<K extends Key>(key: K, value: State[K]) {
  const id = prefix + key;
  if (extension) await chrome.storage.local.set({ [id]: value });
  else localStorage.setItem(id, JSON.stringify(value));
}
export function subscribe<K extends Key>(
  key: K,
  apply: (value: State[K]) => void,
) {
  const id = prefix + key;
  if (extension) {
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
    ) => {
      if (changes[id])
        apply((changes[id].newValue as State[K]) ?? defaults[key]);
    };
    chrome.storage.local.onChanged.addListener(listener);
    return () => chrome.storage.local.onChanged.removeListener(listener);
  }
  const listener = (e: StorageEvent) => {
    if (e.key === id)
      apply(e.newValue ? JSON.parse(e.newValue) : defaults[key]);
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}
