import { NextResponse, type NextRequest } from "next/server";
import { mayOpen, roleForPath } from "@/config/access";
import { isRole } from "@/config/roles";
import { isPublic, SESSION_COOKIE } from "@/config/session";

const demo = () => process.env.DEMO_MODE === "true";
const isOffice = (x: string | null | undefined): x is string => !!x && /^[a-z]{2,20}$/.test(x); // the database decides whether it exists

/** Only this page's own scripts run. Styles are inline because Material UI writes them as it renders. */
function contentPolicy(nonce: string) {
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const nonce = btoa(crypto.randomUUID());
  const policy = contentPolicy(nonce);
  const headers = new Headers(req.headers);
  // Never believe these from the browser
  for (const h of ["x-role", "x-office", "x-path", "x-nonce"]) headers.delete(h);
  headers.set("x-path", path);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", policy);

  const finish = (res: NextResponse) => {
    res.headers.set("content-security-policy", policy);
    return res;
  };

  if (demo()) return finish(demoRoute(req, path, headers));

  // Whether the session is real is checked against the database; this only saves a trip for someone with none
  if (!isPublic(path) && !req.cookies.has(SESSION_COOKIE)) {
    const to = req.nextUrl.clone();
    to.pathname = "/login";
    to.search = "";
    return finish(NextResponse.redirect(to));
  }
  return finish(NextResponse.next({ request: { headers } }));
}

/** Demo mode: no sign-in. The address picks the role and office, kept in cookies. */
function demoRoute(req: NextRequest, path: string, headers: Headers) {
  const saved = req.cookies.get("tl-role")?.value;
  const as = req.nextUrl.searchParams.get("as");
  const fromPath = roleForPath(path) ?? (isRole(as) ? as : null);
  const role = fromPath ?? (isRole(saved) ? saved : "chair");
  const picked = req.nextUrl.searchParams.get("office");
  const last = req.cookies.get("tl-office")?.value;
  const office = role === "dept" || role === "admin" ? "cs" : isOffice(picked) ? picked : isOffice(last) ? last : "cs";
  headers.set("x-role", role);
  headers.set("x-office", office);

  if (!mayOpen(path, role)) {
    const to = req.nextUrl.clone();
    to.pathname = "/denied";
    to.search = `?from=${encodeURIComponent(path)}`;
    return NextResponse.rewrite(to, { request: { headers } });
  }
  const res = NextResponse.next({ request: { headers } });
  // Only a real page load changes who you are: fetching a link in the background must not
  const opened = (req.headers.get("sec-fetch-dest") ?? "document") === "document";
  if (opened && fromPath) res.cookies.set("tl-role", fromPath, { path: "/", sameSite: "lax" });
  if (opened && isOffice(picked)) res.cookies.set("tl-office", picked, { path: "/", sameSite: "lax" });
  return res;
}

// Proxy always runs on Node.js, so settings are read when the server runs, not when it is built
export const config = {
  // Not the API: request bodies can be lost on the way through, and each endpoint checks the session itself
  matcher: ["/((?!api/|_next|favicon.ico|.*\\..*).*)"],
};
