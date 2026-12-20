import { ImageResponse } from "next/og";

/*
 * App icon art (app/icon.tsx, app/apple-icon.tsx): the brand's sindoor disc with the dhwaja,
 * the same mark as components/ramdoot/brand-mark.tsx. Placeholder until the final logo exists
 * (BRAND_GUIDE §2). Path data is Hugeicons Flag02Icon (free), inlined because ImageResponse
 * renders plain SVG only.
 */
const FLAG_PATHS = [
  "M4 7L4 21",
  "M11.7576 3.90865C8.45236 2.22497 5.85125 3.21144 4.55426 4.2192C4.32048 4.40085 4.20358 4.49167 4.10179 4.69967C4 4.90767 4 5.10138 4 5.4888V14.7319C4.9697 13.6342 7.87879 11.9328 11.7576 13.9086C15.224 15.6744 18.1741 14.9424 19.5697 14.1795C19.7633 14.0737 19.8601 14.0207 19.9301 13.9028C20 13.7849 20 13.6569 20 13.4009V5.87389C20 5.04538 20 4.63113 19.8027 4.48106C19.6053 4.33099 19.1436 4.459 18.2202 4.71504C16.64 5.15319 14.3423 5.22532 11.7576 3.90865Z",
];

/** `rounded` = circle (favicon); square with cream padding for the Apple touch icon. */
export function iconImage(size: number, rounded: boolean) {
  const glyph = Math.round(size * 0.54);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: rounded ? "transparent" : "#fbf4e8" }}>
        <div
          style={{
            width: rounded ? size : Math.round(size * 0.84),
            height: rounded ? size : Math.round(size * 0.84),
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "radial-gradient(circle at 35% 30%, #f28c28, #b23d10)",
          }}
        >
          <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none">
            {FLAG_PATHS.map((d) => (
              <path key={d} d={d} stroke="#fff1c9" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </svg>
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
