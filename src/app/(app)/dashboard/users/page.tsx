import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import { RoleSelect } from "@/components/dashboard/role-select";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { auth } from "@/lib/auth";
import {
  parseUserRole,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  USER_ROLES,
} from "@/lib/auth/roles";
import { DashboardPageSkeleton } from "@/components/dashboard/page-skeleton";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "User roles",
};

export default function UsersPage() {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <UsersDirectory />
    </Suspense>
  );
}

async function UsersDirectory() {
  const session = await requireAdmin();
  const result = await auth.api.listUsers({
    query: {
      limit: 100,
      sortBy: "createdAt",
      sortDirection: "desc",
    },
    headers: await headers(),
  });

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            User roles
          </h1>
          <p className="text-sm text-muted-foreground">
            Assign User, Officer, Supervisor, or Admin to other users.
          </p>
        </div>
        <Link href="/dashboard" className={buttonVariants({ variant: "ghost" })}>
          Back to dashboard
        </Link>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Roles</CardTitle>
          <CardDescription className="grid gap-1">
            {USER_ROLES.map((userRole) => (
              <span key={userRole} className="block">
                {ROLE_LABELS[userRole]}: {ROLE_DESCRIPTIONS[userRole]}
              </span>
            ))}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {result.users.length === 0 ? (
            <p className="text-sm text-muted-foreground">No users found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.users.map((user) => {
                  const role = parseUserRole(user.role);
                  const isSelf = user.id === session.user.id;

                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <RoleSelect
                          userId={user.id}
                          role={role}
                          disabled={isSelf}
                        />
                        {isSelf ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            You cannot change your own role.
                          </p>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
