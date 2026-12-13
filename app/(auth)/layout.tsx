import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

// Split layout from the Figma "O1 Sign in" screen: the green introduction
// panel on the left, the form on the right.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,520px)_1fr]">
      <aside
        data-theme="dark"
        className="flex flex-col justify-between gap-8 bg-intro px-6 py-8 text-[#f4f6f1] sm:px-14 sm:py-14"
      >
        <div className="flex flex-col gap-1.5">
          <Logo />
          <p className="text-[13px] text-[#b8c7bc]">Business Permits and Licensing Office, City of Cabuyao</p>
        </div>
        <div className="flex max-w-[440px] flex-col gap-4">
          <h1 className="text-[28px] font-medium leading-[1.12] sm:text-[42px]">
            Apply for or renew your business permit without lining up.
          </h1>
          <p className="hidden max-w-[44ch] text-[15px] leading-relaxed text-[#d3ddd5] sm:block">
            Upload your requirements, follow each office&apos;s review, and download your permit when it is released.
          </p>
        </div>
        <p className="hidden max-w-[48ch] text-[12px] leading-relaxed text-[#b8c7bc] lg:block">
          Fees are paid at the City Treasurer&apos;s Office, City Hall, Monday to Friday, 8:00 AM to 5:00 PM.
        </p>
      </aside>
      <main className="relative flex items-center justify-center px-6 py-14">
        <div className="absolute right-6 top-6">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-[380px]">{children}</div>
      </main>
    </div>
  );
}
