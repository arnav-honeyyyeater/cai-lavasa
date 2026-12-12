import { ImageResponse } from "next/og";

export const alt = "Centre for Artificial Intelligence | CHRIST Pune Lavasa";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(135deg, #00001c 0%, #070d24 60%, #101938 100%)",
          color: "#f2f4f8",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "16px",
              height: "16px",
              background: "#c9a148",
              borderRadius: "999px",
            }}
          />
          <span style={{ fontSize: "20px", letterSpacing: "0.14em", color: "#e2c174" }}>
            CHRIST (DEEMED TO BE UNIVERSITY), PUNE LAVASA
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ fontSize: "72px", fontWeight: 700, lineHeight: 1.02, maxWidth: "920px" }}>
            Centre for Artificial Intelligence
          </div>
          <div style={{ fontSize: "28px", color: "#a6b0c6", maxWidth: "820px" }}>
            Transforming university education through the responsible use of AI.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(242, 244, 248, 0.16)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#a6b0c6",
          }}
        >
          <span>Block 4, Innovation Centre</span>
          <span style={{ color: "#e2c174" }}>@cai.christlavasa</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
