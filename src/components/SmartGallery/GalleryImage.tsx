import Image, { type ImageProps } from "next/image";
import { cloudinaryImageUrl, type CloudinaryImagePreset } from "@/lib/cloudinary-image";

type Props = Omit<ImageProps, "src" | "priority" | "quality" | "unoptimized"> & { src: string };

export default function GalleryImage({
  cloudinaryPreset,
  alt,
  ...props
}: Props & { cloudinaryPreset: CloudinaryImagePreset }) {
  const { src } = props;
  const localPreview = src.startsWith("blob:") || src.startsWith("data:");
  if (localPreview) {
    return <DirectGalleryImage key={src} {...props} alt={alt} />;
  }
  return <Image {...props} alt={alt} src={cloudinaryImageUrl(src, cloudinaryPreset)} />;
}

function DirectGalleryImage({
  src,
  alt,
  fill,
  loading,
  preload,
  style,
  ...props
}: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      alt={alt}
      loading={loading ?? (preload ? "eager" : "lazy")}
      decoding="async"
      style={fill ? { position: "absolute", inset: 0, height: "100%", width: "100%", ...style } : style}
      src={src}
    />
  );
}
