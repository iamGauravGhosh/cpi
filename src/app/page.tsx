import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSession } from "@/lib/session";

const stack = [
  {
    title: "Next.js + Tailwind",
    description: "App Router, TypeScript, and shadcn/ui in src/.",
  },
  {
    title: "Drizzle + Neon",
    description: "Typed Postgres schemas live in src/db/schema.",
  },
  {
    title: "Better Auth",
    description: "Email and password auth with Drizzle on Neon.",
  },
];

export default async function Home() {
  const session = await getSession().catch(() => null);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-16">
      <section className="flex max-w-2xl flex-col gap-4">
        <p className="text-sm font-medium text-muted-foreground">Starter</p>
        <h1 className="font-heading text-4xl font-semibold tracking-tight">
          Next.js, shadcn, Drizzle, Neon, and Better Auth
        </h1>
        <p className="text-lg text-muted-foreground">
          Schemas, database, and auth are split by directory so app tables stay
          separate from Better Auth tables.
        </p>
        <div className="flex flex-wrap gap-2">
          {session ? (
            <Link href="/dashboard" className={buttonVariants()}>
              Open dashboard
            </Link>
          ) : (
            <>
              <Link href="/sign-up" className={buttonVariants()}>
                Create account
              </Link>
              <Link href="/sign-in" className={buttonVariants({ variant: "outline" })}>
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {stack.map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{item.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </div>
  );
}
