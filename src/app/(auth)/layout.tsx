import { CivicLogo } from "@/components/home/civic-logo";
import { ModeToggle } from "@/components/mode-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-6 md:max-w-4xl">
        <CivicLogo className="mr-0 self-center px-0" />
        {children}
      </div>
    </div>
  );
}
