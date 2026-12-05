export type CloudinaryImagePreset = "card" | "gallery" | "lightbox" | "thumb" | "menu" | "og";
export type ImageVariant = "thumb" | "card" | "gallery" | "original";

const PRESETS: Record<CloudinaryImagePreset, string> = {
  card: "f_auto,q_auto:good,w_1200,c_limit",
  gallery: "f_auto,q_auto:good,w_1800,c_limit",
  lightbox: "f_auto,q_auto:good,w_2200,c_limit",
  thumb: "f_auto,q_auto,w_360,c_fill",
  menu: "f_auto,q_auto:good,w_1800,c_limit",
  og: "f_auto,q_auto,w_1200,h_630,c_fill",
};

const R2_VARIANTS: Record<Exclude<ImageVariant, "original">, string> = {
  thumb: ".w160.webp",
  card: ".w480.webp",
  gallery: ".w960.webp",
};

/** Backend contract. Variant rewriting stays opt-in until R2 derivatives are deployed everywhere. */
export function r2ImageUrl(src: string, variant: ImageVariant) {
  if (variant === "original" || process.env.NEXT_PUBLIC_ENABLE_R2_IMAGE_VARIANTS !== "true") return src;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:" || url.host !== "img.cafemaps.net" || url.username || url.password) return src;
    if (!/\.webp$/i.test(url.pathname) || /\.w\d+\.webp$/i.test(url.pathname)) return src;
    url.pathname = url.pathname.replace(/\.webp$/i, R2_VARIANTS[variant]);
    return url.toString();
  } catch {
    return src;
  }
}

export function cloudinaryImageUrl(src: string, preset: CloudinaryImagePreset) {
  try {
    const url = new URL(src);
    const marker = "/image/upload/";
    const markerIndex = url.pathname.indexOf(marker);
    if (url.hostname !== "res.cloudinary.com" || markerIndex === -1) return src;

    const before = url.pathname.slice(0, markerIndex + marker.length);
    const parts = url.pathname.slice(markerIndex + marker.length).split("/");
    const cleanAfter = (parts[0]?.includes(",") ? parts.slice(1) : parts).join("/");
    url.pathname = `${before}${PRESETS[preset]}/${cleanAfter}`;
    return url.toString();
  } catch {
    return src;
  }
}

export function imageUrl(src: string, variant: ImageVariant) {
  return variant === "original" ? src : cloudinaryImageUrl(r2ImageUrl(src, variant), variant);
}
