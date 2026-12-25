import Image from "next/image";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

type Props = {
  /** Sizes the logo by its height, e.g. `h-16`. */
  className?: string;
  /** White rounded backing: the logo has a transparent background and dark lettering. */
  onDark?: boolean;
  /** Only the symbol at the left edge of the logo, for narrow spaces. */
  symbolOnly?: boolean;
};

/** Company logo rendered from `/public/logo.png`; the name is part of the image. */
export function BrandMark({ className, onDark, symbolOnly }: Props) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center", onDark && "rounded-lg bg-white shadow-xs", symbolOnly && "w-9")}>
      <Image
        src="/logo.png"
        alt={siteConfig.name}
        width={212}
        height={80}
        className={cn("h-10 w-auto", symbolOnly && "h-9 w-6 object-cover object-left", className)}
        priority
      />
    </span>
  );
}
