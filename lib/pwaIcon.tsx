import { ImageResponse } from "next/og";

// Icône : le visage de Snappy, de face et à plat. Trois formes seulement, pour
// rester lisible en tout petit : le corps (tout le carré), l'œil et le sourire.
export function renderAppIcon(px: number, cornerRadius = 0) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ff6b35", borderRadius: cornerRadius, overflow: "hidden" }}>
        <svg width={px} height={px} viewBox="0 0 100 100">
          <circle cx="50" cy="42" r="28" fill="#fff3e6" stroke="#201927" strokeWidth="3" />
          <circle cx="50" cy="42" r="19" fill="#201927" />
          <ellipse cx="43" cy="35" rx="6" ry="4.5" fill="#ffffff" />
          <path d="M36 77 Q50 89 64 77" fill="none" stroke="#201927" strokeWidth="6.5" strokeLinecap="round" />
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
