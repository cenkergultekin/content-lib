// content brain işareti: dört yaprak bir merkezde buluşur, iki köşesinden içerik karesi açılır
export default function Logo({ boy = 34 }: { boy?: number }) {
  return (
    <svg className="logo" width={boy} height={boy} viewBox="0 0 100 100" fill="currentColor" role="img" aria-label="content brain">
      <path d="M6 6A44 44 0 0 1 50 50A44 44 0 0 1 6 6Z"/><path d="M50 50A44 44 0 0 1 94 94A44 44 0 0 1 50 50Z"/><path d="M50 6A44 44 0 0 1 94 50H66V34H50Z"/><path d="M50 94A44 44 0 0 1 6 50H34V66H50Z"/>
    </svg>
  );
}
