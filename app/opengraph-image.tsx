import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";

export const alt = "Snap Me - apprends l'anglais avec ce que tu vois";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ORANGE = "#FF6B35";
const INK = "#201927";
const SECOND = "#0F4C5C";
const MUTED = "#5b5366";
const DISPLAY = "Space Grotesk";
const BODY = "Manrope";

function Sparkle({ px, color = ORANGE }: { px: number; color?: string }) {
  return (
    <svg width={px} height={px} viewBox="0 0 24 24">
      <path
        d="M12 2L13.5 9.5L21 11L13.5 12.5L12 20L10.5 12.5L3 11L10.5 9.5L12 2Z"
        fill={color}
      />
    </svg>
  );
}

function Wordmark({ fontSize }: { fontSize: number }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end" }}>
      <span
        style={{
          fontFamily: DISPLAY,
          fontSize,
          fontWeight: 700,
          letterSpacing: -fontSize * 0.03,
          color: INK,
        }}
      >
        snapme
      </span>
      <div
        style={{
          display: "flex",
          marginLeft: fontSize * 0.06,
          marginBottom: fontSize * 0.2,
        }}
      >
        <Sparkle px={Math.round(fontSize * 0.55)} />
      </div>
    </div>
  );
}

async function loadFonts() {
  "use cache";
  cacheLife("max");
  const dir = join(process.cwd(), "assets", "fonts");
  const [display, body] = await Promise.all([
    readFile(join(dir, "SpaceGrotesk-Bold.ttf")),
    readFile(join(dir, "Manrope-Medium.ttf")),
  ]);
  return { display: new Uint8Array(display), body: new Uint8Array(body) };
}

export default async function OgImage() {
  const { display, body } = await loadFonts();

  const snappy = await readFile(join(process.cwd(), "assets", "snappy", "partage.png"), "base64");

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", fontFamily: BODY, background: "#e0edef", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 70px 0 80px" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 640 }}>
          <Wordmark fontSize={64} />
          <div style={{ display: "flex", flexDirection: "column", marginTop: 30, fontFamily: DISPLAY, fontSize: 66, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2, color: INK }}>
            <span>Apprends l&apos;anglais</span>
            <span style={{ color: SECOND }}>avec ce que tu vois.</span>
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 28, fontWeight: 500, lineHeight: 1.4, color: MUTED }}>
            Photographie un objet, découvre son mot en anglais, écoute-le prononcer.
          </div>
        </div>
        <img src={`data:image/png;base64,${snappy}`} alt="" height={400} width={357} />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: DISPLAY, data: display.buffer as ArrayBuffer, weight: 700, style: "normal" },
        { name: BODY, data: body.buffer as ArrayBuffer, weight: 500, style: "normal" },
      ],
    },
  );
}
