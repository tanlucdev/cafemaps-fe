import { imageUrl, type ImageVariant } from "@/lib/cloudinary-image";

// ponytail: Keep recent work only. A larger session cache needs measured repeat navigation.
const recent = new Set<string>();

function remember(url: string) {
  if (recent.size >= 64) {
    const oldest = recent.values().next().value;
    if (oldest !== undefined) recent.delete(oldest);
  }
  recent.add(url);
}

export function preloadAdjacent(images: string[], index: number, variant: ImageVariant, loaded: string) {
  const count = images.length;
  if (count < 2) return;

  const current = imageUrl(images[index], variant);
  if (!recent.has(loaded)) remember(loaded);
  for (const neighbor of [(index - 1 + count) % count, (index + 1) % count]) {
    const url = imageUrl(images[neighbor], variant);
    if (url === current || /^(?:blob|data):/.test(url)) continue;
    const request = URL.parse?.(url, document.baseURI)?.href ?? url;
    if (recent.has(request)) continue;
    remember(request);
    const image = new window.Image();
    image.fetchPriority = "low";
    image.src = url;
    void image.decode?.().catch(() => {});
  }
}
