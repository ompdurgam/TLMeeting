/** Display languages. Kept apart from client code so the server layout can use it too. */
export type Lang = "en" | "hi";

/** Language a new visitor sees. Everyone can switch with EN / हि in the header. */
export const DEFAULT_LANG: Lang = "hi";
