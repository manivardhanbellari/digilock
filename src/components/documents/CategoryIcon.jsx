import { categoryMeta } from "./categories";

const sizes = { sm: ["h-9 w-9 rounded-xl", 17], md: ["h-11 w-11 rounded-xl", 20], lg: ["h-14 w-14 rounded-2xl", 26] };

/** Small coloured tile with the category's icon. */
export default function CategoryIcon({ category, size = "md", className = "" }) {
  const { icon: Icon, tile } = categoryMeta(category);
  const [box, iconSize] = sizes[size];
  return (
    <span className={`grid shrink-0 place-items-center ring-1 ring-inset ${box} ${tile} ${className}`} aria-hidden="true">
      <Icon size={iconSize} />
    </span>
  );
}
