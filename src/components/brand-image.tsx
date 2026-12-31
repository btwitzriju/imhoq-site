import Image, { type StaticImageData } from "next/image";

// Shows an image uploaded from the admin panel (/files/...), or the built-in image when none is set.
export function BrandImage({ src, fallback, alt, className, priority, sizes }: { src: string; fallback: StaticImageData; alt: string; className?: string; priority?: boolean; sizes?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={className} loading={priority ? "eager" : "lazy"} decoding="async" />;
  }
  return <Image src={fallback} alt={alt} className={className} priority={priority} sizes={sizes} />;
}
