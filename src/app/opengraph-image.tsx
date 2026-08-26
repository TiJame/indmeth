import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadPoppinsSemiBold() {
  const css = await fetch("https://fonts.googleapis.com/css2?family=Poppins:wght@600").then(
    (res) => res.text()
  );
  const match = css.match(/src: url\(([^)]+)\) format\('truetype'\)/);
  const fontUrl = match?.[1];
  if (!fontUrl) throw new Error("Could not resolve Poppins font URL");
  return fetch(fontUrl).then((res) => res.arrayBuffer());
}

export default async function Image() {
  const poppins = await loadPoppinsSemiBold();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          backgroundColor: "#0D1B2A",
          padding: "80px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: "380px",
            height: "100%",
            background:
              "linear-gradient(135deg, rgba(8,150,156,0) 0%, rgba(8,150,156,0.18) 100%)",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", width: 26, height: 78, backgroundColor: "#08969C", transform: "skewX(-12deg)" }} />
          <div style={{ display: "flex", width: 26, height: 78, backgroundColor: "#F2F4F7", transform: "skewX(-12deg)", marginLeft: -6 }} />
        </div>
        <div style={{ display: "flex", fontSize: 88, fontFamily: "Poppins", fontWeight: 600, color: "#F2F4F7", marginTop: 28 }}>
          Ind<span style={{ color: "#08969C" }}>Meth</span>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 30,
            fontFamily: "Poppins",
            fontWeight: 500,
            color: "rgba(242,244,247,0.8)",
            letterSpacing: 1,
          }}
        >
          {siteConfig.tagline}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Poppins", data: poppins, weight: 600, style: "normal" }],
    }
  );
}
