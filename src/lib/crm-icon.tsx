import { ImageResponse } from "next/og";
import { IMHOQ_LOGO_DATA_URI } from "./logo-data";

/**
 * Runtime-generated icon/splash PNGs using the imhoq logo
 * (embedded in logo-data.ts) on white, matching the logo background.
 * Keeps icon URLs without binary files in the repo.
 */
function logoDataUri() {
  return IMHOQ_LOGO_DATA_URI;
}

export function crmIconResponse(size: number, maskable = false) {
  const logoWidth = Math.round(size * (maskable ? 0.68 : 0.88));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#ffffff" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoDataUri()} width={logoWidth} alt="" />
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=31536000, immutable" } }
  );
}

/** iOS splash (apple-touch-startup-image): logo graphic centred on white. */
export function crmSplashResponse(width: number, height: number) {
  const logoWidth = Math.round(Math.min(width, height) * 0.72);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", backgroundColor: "#ffffff", fontFamily: "sans-serif" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoDataUri()} width={logoWidth} alt="" />
        <div style={{ marginTop: 36, fontSize: Math.round(Math.min(width, height) * 0.045), fontWeight: 700, color: "#0a1f5c", letterSpacing: 2 }}>CRM</div>
      </div>
    ),
    { width, height, headers: { "Cache-Control": "public, max-age=31536000, immutable" } }
  );
}
