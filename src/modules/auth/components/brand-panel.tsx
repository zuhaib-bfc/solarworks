import { BrandMark } from "@/components/brand/brand-mark";
import { siteConfig } from "@/config/site";

/** Left half of the login/register screens: gradient, decorative arcs, hero content slot. */
export function BrandPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative hidden w-1/2 select-none flex-col justify-between overflow-hidden bg-gradient-to-br from-[#12283f] via-[#1d466f] to-[#254b73] p-12 lg:flex xl:p-16">
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <svg className="h-full w-full" viewBox="0 0 600 800" fill="none" xmlns="http://www.w3.org/2000/svg">
          {[100, 50, 0, -50, -100].map((y, i) => (
            <path
              key={y}
              d={`M${-100 + i * 50} ${y} C ${200 + i * 50} ${150 - i * 30}, ${450 + i * 70} ${350 - i * 30}, ${500 + i * 80} 850`}
              stroke="white"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      </div>
      <div className="pointer-events-none absolute -right-20 -top-20 h-[450px] w-[450px] rounded-full bg-[#2d6fa8]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-[350px] w-[350px] rounded-full bg-[#9e6761]/20 blur-3xl" />

      <div className="relative z-10">
        <BrandMark onDark className="h-16" />
      </div>
      <div className="relative z-10 max-w-[480px]">{children}</div>
      <p className="relative z-10 text-[13px] font-medium text-white/60">{siteConfig.copyright}</p>
    </div>
  );
}
