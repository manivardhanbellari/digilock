// Responsive photo from public/images. Every photo ships in a large and a small WebP.
const photos = {
  "family-hero": [[1200, 800], [640, 427]],
  "woman-phone": [[800, 1000], [480, 600]],
  "couple-phone": [[960, 640], [560, 373]],
  "couple-paperwork": [[960, 640], [560, 373]],
  elders: [[800, 1000], [480, 600]],
  "family-selfie": [[800, 1000], [480, 600]],
  "man-phone": [[960, 600], [560, 350]],
  "scan-phone": [[800, 1000], [480, 600]],
  graduate: [[800, 1000], [480, 600]],
  traveller: [[800, 1000], [480, 600]],
  professional: [[800, 1000], [480, 600]],
  "papers-home": [[960, 640], [480, 320]],
  "family-call": [[960, 640], [480, 320]],
  "new-home": [[960, 640], [480, 320]],
  newborn: [[960, 640], [480, 320]],
  "family-car": [[960, 640], [480, 320]],
  wedding: [[960, 640], [480, 320]],
  retired: [[960, 640], [480, 320]],
  doctor: [[960, 640], [480, 320]],
};

/**
 * @param {{ name: keyof photos, alt: string, sizes?: string, priority?: boolean, className?: string }} props
 */
export default function Photo({ name, alt, sizes = "(min-width: 1024px) 50vw, 100vw", priority = false, className = "", position }) {
  const [[width, height], [smallWidth]] = photos[name];
  return (
    <img
      src={`/images/${name}-${width}.webp`}
      srcSet={`/images/${name}-${smallWidth}.webp ${smallWidth}w, /images/${name}-${width}.webp ${width}w`}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={`h-full w-full object-cover ${className}`}
      style={position ? { objectPosition: position } : undefined}
    />
  );
}
