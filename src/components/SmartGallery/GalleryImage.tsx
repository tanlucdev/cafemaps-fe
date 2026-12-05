import { type ImageProps } from "next/image";
import { useCallback, useState } from "react";
import { type ImageVariant } from "@/lib/cloudinary-image";
import ResponsiveImage from "@/components/images/ResponsiveImage";

type Props = Omit<ImageProps, "src" | "priority" | "quality" | "unoptimized"> & { src: string };

export default function GalleryImage({
  variant,
  viewportOnly,
  alt,
  ...props
}: Props & { variant: ImageVariant; viewportOnly?: boolean }) {
  const { src } = props;
  const localPreview = src.startsWith("blob:") || src.startsWith("data:");
  const [visible, setVisible] = useState(false);
  const observe = useCallback((element: HTMLSpanElement | null) => {
    if (!element || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);
  const image = localPreview
    ? <DirectGalleryImage key={src} {...props} alt={alt} />
    : <ResponsiveImage {...props} alt={alt} variant={variant} />;

  if (!viewportOnly) return image;

  return (
    <span className="relative block h-full w-full" ref={observe}>
      {visible && image}
    </span>
  );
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
