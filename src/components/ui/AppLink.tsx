"use client";

import Link from "next/link";
import { useContext, type AnchorHTMLAttributes } from "react";
import { roleForPath } from "@/config/access";
import { PortalCtx } from "@/providers/PortalProvider";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

/** Links do not prefetch: every screen reads the database, and a click during a prefetch could be lost.
 * A link that reloads the page when it leads to another role's screens, so the whole portal changes over.
 */
export default function AppLink({ href, ...rest }: Props) {
  const role = useContext(PortalCtx)?.role;
  const target = roleForPath(href.split(/[?#]/)[0]);
  return role && target && target !== role ? <a href={href} {...rest} /> : <Link href={href} prefetch={false} {...rest} />;
}
