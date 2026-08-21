"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import {
  ROLE_LABELS,
  USER_ROLES,
  type UserRole,
} from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

type RoleSelectProps = {
  userId: string;
  role: UserRole;
  disabled?: boolean;
};

export function RoleSelect({ userId, role, disabled }: RoleSelectProps) {
  const router = useRouter();
  const [value, setValue] = useState<UserRole>(role);
  const [pending, setPending] = useState(false);

  async function handleChange(nextRole: UserRole) {
    if (nextRole === value) {
      return;
    }

    const previous = value;
    setValue(nextRole);
    setPending(true);

    const { error } = await authClient.admin.setRole({
      userId,
      role: nextRole,
    });

    setPending(false);

    if (error) {
      setValue(previous);
      toast.error(error.message ?? "Unable to update role.");
      return;
    }

    toast.success(`Role updated to ${ROLE_LABELS[nextRole]}.`);
    router.refresh();
  }

  return (
    <select
      aria-label="User role"
      value={value}
      disabled={disabled || pending}
      onChange={(event) => handleChange(event.target.value as UserRole)}
      className={cn(
        "h-8 min-w-36 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "dark:bg-input/30",
      )}
    >
      {USER_ROLES.map((userRole) => (
        <option key={userRole} value={userRole}>
          {ROLE_LABELS[userRole]}
        </option>
      ))}
    </select>
  );
}
