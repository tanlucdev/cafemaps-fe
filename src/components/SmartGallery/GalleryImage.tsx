import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { cloudinaryImageUrl, type CloudinaryImagePreset } from "@/lib/cloudinary-image";

type Props = Omit<ImageProps, "src" | "priority" | "quality" | "unoptimized"> & { src: string };

export default function GalleryImage({
  cloudinaryPreset,
  alt,
  ...props
}: Props & { cloudinaryPreset: CloudinaryImagePreset }) {
  const { src } = props;
  const localPreview = src.startsWith("blob:") || src.startsWith("data:");
  const resize = Boolean(process.env.NEXT_PUBLIC_VERCEL_URL) && src.startsWith("https://img.cafemaps.net/");
  if (localPreview || resize) {
    return <DirectGalleryImage key={src} {...props} alt={alt} resize={resize} thumbnail={cloudinaryPreset === "thumb"} />;
  }
  return <Image {...props} alt={alt} src={cloudinaryImageUrl(src, cloudinaryPreset)} />;
}

function DirectGalleryImage({
  src,
  alt,
  fill,
  sizes,
  loading,
  preload,
  style,
  onError,
  resize,
  thumbnail,
  ...props
}: Props & { resize: boolean; thumbnail: boolean }) {
  const [fallback, setFallback] = useState(false);
  const optimize = resize && !fallback;
  // ponytail: Vercel offers width variants. Height caps need a transform that accepts both dimensions.
  const widths = thumbnail ? [128, 256] : [384, 640, 828, 1080, 1200];
  const variant = (width: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={String(optimize)}
      {...props}
      alt={alt}
      loading={loading ?? (preload ? "eager" : "lazy")}
      decoding="async"
      style={fill ? { position: "absolute", inset: 0, height: "100%", width: "100%", ...style } : style}
      sizes={optimize ? sizes : undefined}
      srcSet={optimize ? widths.map((width) => `${variant(width)} ${width}w`).join(", ") : undefined}
      src={optimize ? variant(thumbnail ? 256 : 1200) : src}
      onError={optimize ? () => setFallback(true) : onError}
    />
  );
}
