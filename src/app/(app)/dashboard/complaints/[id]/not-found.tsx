import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function ComplaintNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start gap-3 px-4 py-16">
      <h1 className="font-heading text-2xl font-semibold">Complaint not found</h1>
      <p className="text-sm text-muted-foreground">
        It may have been removed, or the link is incorrect.
      </p>
      <Link href="/dashboard/complaints" className={buttonVariants()}>
        Back to my complaints
      </Link>
    </div>
  );
}
