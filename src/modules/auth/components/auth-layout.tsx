import { BrandMark } from "@/components/brand/brand-mark";
import { BrandPanel } from "./brand-panel";

type Props = {
  hero: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

/** Split-screen shell shared by login and register. */
export function AuthLayout({ hero, title, subtitle, children }: Props) {
  return (
    <div className="flex min-h-screen">
      <BrandPanel>{hero}</BrandPanel>
      <div className="flex flex-1 items-center justify-center p-8 lg:p-12">
        <div className="anim-fade-in-up w-full max-w-[400px]">
          <div className="mb-8 flex items-center lg:hidden">
            <BrandMark className="h-16" />
          </div>
          <h2 className="text-[28px] font-extrabold tracking-tight text-foreground">{title}</h2>
          <p className="mb-8 mt-1.5 text-[15px] text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
