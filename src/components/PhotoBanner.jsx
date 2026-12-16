import Photo from "./landing/Photo";

/** Header banner: a short message on the left, a photo fading in from the right. */
export default function PhotoBanner({ name, alt, position = "50% 40%", title, children }) {
  return (
    <div className="relative isolate h-40 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 shadow-sm ring-1 ring-slate-200/70 sm:h-48 dark:ring-white/10">
      <div className="absolute inset-y-0 right-0 -z-10 w-full sm:w-3/5 sm:[mask-image:linear-gradient(to_right,transparent,black_40%)]">
        <Photo name={name} alt={alt} position={position} sizes="(min-width: 640px) 50vw, 100vw" />
      </div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/85 via-slate-950/50 to-transparent sm:hidden" />
      <div className="flex h-full max-w-md flex-col justify-center p-5 text-white sm:p-7">
        <p className="text-lg font-bold leading-snug sm:text-xl">{title}</p>
        {children && <p className="mt-1 text-sm text-slate-200">{children}</p>}
      </div>
    </div>
  );
}
