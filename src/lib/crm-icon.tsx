import { ImageResponse } from "next/og";

/**
 * Runtime-generated PWA icon (PNG) for the imhoq CRM.
 * Keeps the icon URLs (/icons/crm-*.png) without binary files in the repo:
 * dark ink background, emerald rounded square, white "imhoq" + emerald dot.
 * Maskable variant uses a smaller square so the mark stays in the safe zone.
 */
export function crmIconResponse(size: number, maskable = false) {
  const square = Math.round(size * (maskable ? 0.58 : 0.72));
  const fontSize = Math.round(size * (maskable ? 0.145 : 0.18));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#10201b",
        }}
      >
        <div
          style={{
            width: square,
            height: square,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#0b6b4f",
            borderRadius: Math.round(square * 0.22),
            fontSize,
            fontWeight: 800,
            letterSpacing: -Math.max(1, Math.round(fontSize * 0.03)),
            color: "#ffffff",
            fontFamily: "sans-serif",
          }}
        >
          <span>imhoq</span>
          <span style={{ color: "#34d399" }}>.</span>
        </div>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    }
  );
}
