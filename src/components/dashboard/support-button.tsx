"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supportIssueAction } from "@/lib/civic/actions";

export function SupportButton({
  issueId,
  alreadySupported,
}: {
  issueId: string;
  alreadySupported: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  if (alreadySupported) {
    return (
      <Button type="button" variant="secondary" size="sm" disabled>
        Affects you too
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        const result = await supportIssueAction(issueId);
        setPending(false);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Marked as affecting you too.");
        router.refresh();
      }}
    >
      {pending ? "Saving…" : "This affects me too"}
    </Button>
  );
}
