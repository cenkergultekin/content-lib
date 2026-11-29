import type { Platform } from "./lib";

// Brand glyphs from Simple Icons (simpleicons.org), used consistently across Studio.
export function SocialIcon({ platform }: { platform: Platform }) {
  return <img className={`social-icon social-icon-${platform}`} src={`/social-${platform}.svg`} alt="" aria-hidden="true" />;
}
