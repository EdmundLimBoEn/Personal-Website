import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getPreviews } from "@/lib/photos";

export const alt = "Edmund Lim · Photographer and developer in Singapore";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const [print] = getPreviews("print");
  const image = print && await sharp(path.join(process.cwd(), "public", print.photo.src))
    .resize(960, 640)
    .jpeg({ quality: 86 })
    .toBuffer();

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "64px 76px",
          background: "#f8f8f5",
          color: "#191a1a",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 28, color: "#244ee8", marginBottom: 38 }}>edmundlim.systems</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 136, fontWeight: 700, letterSpacing: "-0.04em", WebkitTextStroke: "4px #191a1a", lineHeight: 0.92 }}>
            <span>Edmund</span>
            <div style={{ display: "flex" }}>Lim<span style={{ color: "#244ee8", WebkitTextStroke: "4px #244ee8" }}>.</span></div>
          </div>
          <div style={{ marginTop: 42, fontSize: 31, color: "#56585b", letterSpacing: "-0.03em" }}>
            Photographer &amp; developer
          </div>
        </div>
        {print && image && (
          <div style={{
            display: "flex",
            flexDirection: "column",
            background: "white",
            padding: "16px 16px 0",
            transform: "rotate(5deg)",
            boxShadow: "0 14px 36px rgba(20,20,10,.18)",
          }}>
            <img width={480} height={320} alt="" src={`data:image/jpeg;base64,${image.toString("base64")}`} />
            <div style={{ display: "flex", alignItems: "center", height: 68, fontSize: 24, marginLeft: 8 }}>
              {print.title}{print.year && `, ${print.year}`}
            </div>
          </div>
        )}
      </div>
    ),
    size
  );
}
