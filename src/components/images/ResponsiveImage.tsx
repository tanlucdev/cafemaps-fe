"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { imageUrl, r2ImageUrl, type ImageVariant } from "@/lib/cloudinary-image";

type Props = Omit<ImageProps, "src" | "priority" | "quality" | "unoptimized"> & {
  src: string;
  variant: ImageVariant;
};

export default function ResponsiveImage(props: Props) {
  return <ImageWithFallback key={`${props.variant}:${props.src}`} {...props} />;
}

function ImageWithFallback({ src, alt, variant, onError, ...props }: Props) {
  const [failed, setFailed] = useState(false);
  const candidate = failed ? src : imageUrl(src, variant);
  const cardVariant = variant === "card" && r2ImageUrl(src, "card") !== src;
  const image = (
    <Image
      {...props}
      alt={alt}
      src={candidate}
      unoptimized
      onError={(event) => {
        if (!failed && candidate !== src) setFailed(true);
        else onError?.(event);
      }}
    />
  );

  if (!cardVariant) return image;

  // Next Image omits srcset when unoptimized. Let the browser pick the card width.
  return (
    <picture className={props.fill ? "absolute inset-0" : undefined}>
      {!failed && (
        <source srcSet={`${candidate} 480w, ${r2ImageUrl(src, "gallery")} 960w`} sizes={props.sizes} />
      )}
      {image}
    </picture>
  );
}
