export const SESSION_COOKIE = "tl_session";
/** Pages that work without signing in. */
export const isPublic = (path: string) => path === "/login";
