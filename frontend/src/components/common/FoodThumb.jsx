// Small food illustrations drawn with SVG, so no image files are needed.
// To use a real photo later, pass an `image` prop (a URL or an imported file).
const ART = {
  cooked: (
    <>
      <path d="M17 15c-2-2 2-4 0-7M24 15c-2-2 2-4 0-7M31 15c-2-2 2-4 0-7" fill="none" stroke="#85607a" strokeWidth="2" strokeLinecap="round" />
      <rect x="8" y="20" width="32" height="4" rx="2" fill="#b86f26" />
      <path d="M10 24h28c0 8-6 14-14 14S10 32 10 24z" fill="#d98a3d" />
    </>
  ),
  fruit: (
    <>
      <path d="M24 14c-4-3-12-1-12 9 0 8 5 14 9 14 2 0 2-1 3-1s1 1 3 1c4 0 9-6 9-14 0-10-8-12-12-9z" fill="#c4566b" />
      <path d="M24 14c0-4 2-6 5-7" stroke="#4f7d57" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M27 9c3-2 6-1 7 1-3 2-6 2-7-1z" fill="#6fa876" />
    </>
  ),
  bakery: (
    <>
      <path d="M8 28c0-9 7-14 16-14s16 5 16 14v6a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="#d6a76a" />
      <path d="M17 22l3 5M24 20l3 5M31 22l3 5" stroke="#a8742f" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  packaged: (
    <>
      <path d="M8 17l16-7 16 7v16l-16 7-16-7z" fill="#a58fc4" />
      <path d="M8 17l16 7 16-7M24 24v16" stroke="#5b3b52" strokeWidth="2" fill="none" strokeLinejoin="round" />
    </>
  ),
};

const TILE = { cooked: "#fdf0d9", fruit: "#e8f3ea", bakery: "#f7ead6", packaged: "#efe5f7" };

function pickArt(category = "") {
  const c = category.toLowerCase();
  if (c.includes("fruit") || c.includes("vegetable")) return "fruit";
  if (c.includes("bak") || c.includes("bread")) return "bakery";
  if (c.includes("pack")) return "packaged";
  return "cooked";
}

export default function FoodThumb({ category, size = 44, image, alt = "" }) {
  const key = pickArt(category);
  const box = {
    width: size,
    height: size,
    borderRadius: Math.round(size / 4),
    background: TILE[key],
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flex: "none",
    overflow: "hidden",
  };

  if (image) return <img src={image} alt={alt} style={{ ...box, objectFit: "cover" }} />;

  return (
    <span style={box} aria-hidden="true">
      <svg width={size * 0.78} height={size * 0.78} viewBox="0 0 48 48">
        {ART[key]}
      </svg>
    </span>
  );
}