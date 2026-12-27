import type { ReactNode } from "react";

/**
 * A plain link on purpose: the village loads from scratch, so the classic
 * portfolio never fetches anything 3D ahead of time.
 */
export function VillageLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a className={className} href="/">
      {children}
    </a>
  );
}
