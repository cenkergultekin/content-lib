import type { Platform } from "./lib";

export function SocialIcon({ platform }: { platform: Platform }) {
  if (platform === "instagram") return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" />
      <circle cx="17.6" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
  const note = "M14 2h3a5.5 5.5 0 0 0 5 5v3a9 9 0 0 1-5-1.7v7.2a6.6 6.6 0 1 1-7.6-6.5v3.3a3.4 3.4 0 1 0 4.6 3.2z";
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 25 25">
    <path d={note} transform="translate(-1 -.5)" fill="#25f4ee" />
    <path d={note} transform="translate(1 .8)" fill="#fe2c55" /><path d={note} fill="white" />
  </svg>;
}
