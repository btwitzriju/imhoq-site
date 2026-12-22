import { readFileSync } from "fs";
import path from "path";
import { ImageResponse } from "next/og";

/**
 * Runtime-generated icon/splash PNGs using Riju's actual imhoq logo
 * (public/images/imhoq-logo.png) on the website's cream colour.
 * Keeps icon URLs without binary files in the repo.
 */
function logoDataUri() {
  const file = readFileSync(path.join(process.cwd(), "public/images/imhoq-logo.png"));
  return `data:image/png;base64,${file.toString("base64")}`;
}

export function crmIconResponse(size: number, maskable = false) {
  const logoWidth = Math.round(size * (maskable ? 0.68 : 0.88));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#fff1e3" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoDataUri()} width={logoWidth} alt="" />
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=31536000, immutable" } }
  );
}

/** iOS splash (apple-touch-startup-image): logo graphic centred on cream. */
export function crmSplashResponse(width: number, height: number) {
  const logoWidth = Math.round(Math.min(width, height) * 0.72);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", backgroundColor: "#fff1e3", fontFamily: "sans-serif" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoDataUri()} width={logoWidth} alt="" />
        <div style={{ marginTop: 36, fontSize: Math.round(Math.min(width, height) * 0.045), fontWeight: 700, color: "#1c2033", letterSpacing: 2 }}>CRM</div>
      </div>
    ),
    { width, height, headers: { "Cache-Control": "public, max-age=31536000, immutable" } }
  );
}
