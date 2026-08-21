import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Building2,
  ClipboardList,
  GitBranch,
  MapPinned,
  Route,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

import { AccountabilityTables } from "@/components/home/accountability-tables";
import { CivicIssueMap } from "@/components/home/civic-map";
import { CivicLogo } from "@/components/home/civic-logo";
import { HomeFaq } from "@/components/home/faq";
import { homeNavItems } from "@/components/home/nav-items";
import {
  CommunityIssueCard,
  ComplaintDashboardMock,
  ReportComposerMock,
} from "@/components/home/product-mocks";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export function LandingPage() {
  const primaryHref = "/sign-up";
  const primaryLabel = "Report an issue";

  return (
    <main className="overflow-x-clip">
      <Hero primaryHref={primaryHref} primaryLabel={primaryLabel} />
      <Problem />
      <HowItWorks />
      <Tracking />
      <Escalation />
      <PublicMap />
      <Accountability />
      <Architecture />
      <Scenario />
      <Definition />
      <FaqSection />
      <FinalCta primaryHref={primaryHref} primaryLabel={primaryLabel} />
      <SiteFooter />
    </main>
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm font-medium tracking-wide text-primary">{children}</p>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-heading text-3xl font-medium tracking-tight text-balance sm:text-4xl">
      {children}
    </h2>
  );
}

function SectionLead({ children }: { children: React.ReactNode }) {
  return (
    <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
      {children}
    </p>
  );
}

function Hero({
  primaryHref,
  primaryLabel,
}: {
  primaryHref: string;
  primaryLabel: string;
}) {
  return (
    <section className="relative pt-28 pb-20 sm:pt-32 sm:pb-28">
      <div className="pointer-events-none absolute inset-0 civic-grid opacity-70" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,oklch(0.72_0.08_195_/_0.22),transparent_58%)]" />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col gap-6">
          <Badge variant="secondary" className="w-fit">
            Smart civic grievance & accountability
          </Badge>
          <h1 className="font-heading text-4xl leading-[1.1] font-medium tracking-tight text-balance sm:text-5xl lg:text-6xl">
            From reporting to resolution.
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            CivicResolve helps citizens identify the right department, file an
            effective complaint, track it across government portals, escalate when
            nothing happens, and see recurring problems on a public map.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={primaryHref} className={buttonVariants({ size: "lg" })}>
              {primaryLabel}
              <ArrowRight />
            </Link>
            <Link
              href="#map"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              View the civic map
            </Link>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span>Does not replace official portals</span>
            <span>Personal tracking + public accountability</span>
          </div>
        </div>
        <div className="relative mb-8">
          <ReportComposerMock />
          <div className="absolute -right-2 -bottom-6 hidden max-w-56 rounded-xl border bg-background/95 p-3 text-xs shadow-lg sm:block">
            <p className="font-medium">Next step ready</p>
            <p className="mt-1 text-muted-foreground">
              Unresolved for 8 days. You may now escalate to a higher authority.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Problem() {
  return (
    <section id="problem" className="scroll-mt-28 py-20 sm:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4">
        <div className="flex max-w-2xl flex-col gap-3">
          <SectionEyebrow>The problem</SectionEyebrow>
          <SectionTitle>Filing is not the hard part. Getting it resolved is.</SectionTitle>
          <SectionLead>
            Citizens often do not know which department owns a pothole, a dark
            street, or delayed water supply — and after they complain, the ticket
            disappears into a portal they never open again.
          </SectionLead>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <Badge variant="outline" className="w-fit">
                Problem 1
              </Badge>
              <CardTitle className="text-xl">Finding the right place to complain</CardTitle>
              <CardDescription>
                Garbage, potholes, streetlights, drainage, water, delayed services —
                people do not know which department is responsible, which portal to
                use, what to attach, or how to write an effective complaint.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <Badge variant="outline" className="w-fit">
                Problem 2
              </Badge>
              <CardTitle className="text-xl">What happens after the complaint?</CardTitle>
              <CardDescription>
                Tracking progress, confirming that action was actually taken,
                knowing when to escalate, and knowing whom to approach next are all
                left to the citizen.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    title: "Report the issue",
    body: "Describe the problem in plain language. Add a photograph and a location.",
    icon: ClipboardList,
  },
  {
    title: "AI identifies it",
    body: "The system classifies the issue, category, likely authority, and location.",
    icon: Sparkles,
  },
  {
    title: "Find the correct channel",
    body: "Official portal, department, required information, and filing instructions — without a Google scavenger hunt.",
    icon: Route,
  },
  {
    title: "Generate the complaint",
    body: "A structured subject and letter you can review, then submit through the official channel.",
    icon: ShieldCheck,
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-28 bg-muted/40 py-20 sm:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4">
        <div className="flex max-w-2xl flex-col gap-3">
          <SectionEyebrow>How it works</SectionEyebrow>
          <SectionTitle>A smart layer, not another government website</SectionTitle>
          <SectionLead>
            CivicResolve sits between the citizen and fragmented official systems.
            You still file where the law requires. The platform handles
            classification, drafting, tracking, and the next move.
          </SectionLead>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <Card key={step.title} className="h-full">
              <CardHeader>
                <div className="mb-2 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <step.icon className="size-4" />
                </div>
                <p className="text-xs font-medium text-muted-foreground">
                  Step {index + 1}
                </p>
                <CardTitle>{step.title}</CardTitle>
                <CardDescription>{step.body}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function Tracking() {
  return (
    <section id="tracking" className="scroll-mt-28 py-20 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <SectionEyebrow>Complaint tracking</SectionEyebrow>
          <SectionTitle>One place to watch tickets that live elsewhere</SectionTitle>
          <SectionLead>
            After filing, save the official reference number. CivicResolve keeps a
            personal dashboard of status, age, and whether the issue is still
            waiting — even when the actual complaints sit in different government
            systems.
          </SectionLead>
        </div>
        <ComplaintDashboardMock />
      </div>
    </section>
  );
}

const escalation = [
  { title: "Complaint filed", body: "Reference number saved. Clock starts." },
  { title: "Wait the prescribed period", body: "The platform watches days pending." },
  { title: "No resolution?", body: "Escalate to the next authority, with a draft letter." },
  { title: "Still unresolved?", body: "Grievance, appeal, or RTI — with instructions." },
];

function Escalation() {
  return (
    <section id="escalation" className="scroll-mt-28 bg-muted/40 py-20 sm:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4">
        <div className="flex max-w-2xl flex-col gap-3">
          <SectionEyebrow>Smart escalation</SectionEyebrow>
          <SectionTitle>When nothing happens, the next step is already written</SectionTitle>
          <SectionLead>
            Citizens should not have to wonder what to do now. CivicResolve shows
            the relevant authority, a suggested timeline, a ready-to-edit
            escalation letter, and an RTI draft where that is the appropriate path.
          </SectionLead>
        </div>
        <ol className="grid gap-4 md:grid-cols-4">
          {escalation.map((item, index) => (
            <li key={item.title} className="relative">
              <Card className="h-full">
                <CardHeader>
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {index + 1}
                  </span>
                  <CardTitle>{item.title}</CardTitle>
                  <CardDescription>{item.body}</CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function PublicMap() {
  return (
    <section id="map" className="scroll-mt-28 py-20 sm:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4">
        <div className="flex max-w-2xl flex-col gap-3">
          <SectionEyebrow>Public civic issue map</SectionEyebrow>
          <SectionTitle>Recurring problems become visible, ward by ward</SectionTitle>
          <SectionLead>
            Individual reports can surface on a public map. Neighbours can mark
            that the same streetlight, garbage pile, or drain affects them too —
            turning private tickets into community-level accountability.
          </SectionLead>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <CivicIssueMap />
          <CommunityIssueCard />
        </div>
      </div>
    </section>
  );
}

function Accountability() {
  return (
    <section id="accountability" className="scroll-mt-28 bg-muted/40 py-20 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl items-start gap-10 px-4 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="flex flex-col gap-4">
          <SectionEyebrow>Accountability dashboard</SectionEyebrow>
          <SectionTitle>Where issues cluster, and how long they sit</SectionTitle>
          <SectionLead>
            Area-wise and issue-wise views highlight frequent problems, wards with
            large unresolved backlogs, departments with recurring complaints, and
            average resolution times.
          </SectionLead>
        </div>
        <Card>
          <CardContent className="pt-4">
            <AccountabilityTables />
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function Architecture() {
  const nodes = [
    { label: "Citizen", icon: Users },
    { label: "Web app", icon: ClipboardList },
    { label: "AI grievance engine", icon: GitBranch },
    { label: "Civic issue map", icon: MapPinned },
    { label: "Backend & database", icon: Building2 },
    { label: "Government portals", icon: Bell },
  ];

  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4">
        <div className="flex max-w-2xl flex-col gap-3">
          <SectionEyebrow>Architecture</SectionEyebrow>
          <SectionTitle>Identify, report, navigate, track, escalate, learn</SectionTitle>
          <SectionLead>
            Two halves of the same system: a personal grievance assistant for one
            citizen, and a public map that shows what keeps happening in a place.
          </SectionLead>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {nodes.map((node) => (
            <div
              key={node.label}
              className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                <node.icon className="size-4" />
              </span>
              <span className="font-medium">{node.label}</span>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Individual complaint management plus community-level visibility — not
          another “submit a form” website.
        </p>
      </div>
    </section>
  );
}

const story = [
  "Rahul notices garbage has not been collected for five days and opens CivicResolve.",
  "He uploads a photograph and location.",
  "AI identifies garbage collection under municipal sanitation.",
  "The platform shows the official complaint channel.",
  "AI generates the complaint. Rahul reviews and submits it.",
  "He saves the complaint number. Tracking starts.",
  "Five days later it is still unresolved. CivicResolve tells him he may escalate.",
  "He gets an escalation draft for the higher authority.",
  "Meanwhile 23 residents report the same pile. The map now shows a community-level failure.",
];

function Scenario() {
  return (
    <section className="bg-muted/40 py-20 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <SectionEyebrow>Example scenario</SectionEyebrow>
          <SectionTitle>From one uncollected street to a ward-level signal</SectionTitle>
          <SectionLead>
            The platform starts by helping one citizen. When neighbours confirm the
            same problem, it becomes evidence of a public failure.
          </SectionLead>
        </div>
        <ol className="flex flex-col gap-3">
          {story.map((item, index) => (
            <li key={item} className="flex gap-3 text-sm leading-relaxed">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {index + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Definition() {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 text-center">
        <SectionEyebrow>The one-line definition</SectionEyebrow>
        <blockquote className="mt-6 font-heading text-2xl font-medium tracking-tight text-balance sm:text-3xl">
          CivicResolve is a smart civic grievance platform that helps citizens
          navigate government complaint systems, track their grievances,
          intelligently escalate unresolved issues, and visualize community-level
          civic problems through a public accountability map.
        </blockquote>
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section className="bg-muted/40 py-20 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="flex flex-col gap-3">
          <SectionEyebrow>Questions</SectionEyebrow>
          <SectionTitle>Built around the full journey</SectionTitle>
          <SectionLead>
            Identify → Report → Navigate → Track → Escalate → Resolve → Learn from
            community data.
          </SectionLead>
        </div>
        <Card>
          <CardContent className="pt-2">
            <HomeFaq />
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function FinalCta({
  primaryHref,
  primaryLabel,
}: {
  primaryHref: string;
  primaryLabel: string;
}) {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-primary px-6 py-12 text-primary-foreground sm:px-12">
          <h2 className="font-heading max-w-2xl text-3xl font-medium tracking-tight text-balance sm:text-4xl">
            Get a civic problem from the street to a decision.
          </h2>
          <p className="max-w-xl text-primary-foreground/80">
            Report it, file it in the right place, watch it, and escalate with a
            draft already written — then see whether your neighbourhood is dealing
            with the same thing.
          </p>
          <Link
            href={primaryHref}
            className={cn(
              buttonVariants({ size: "lg", variant: "secondary" }),
              "text-foreground",
            )}
          >
            {primaryLabel}
            <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t py-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <CivicLogo className="mr-0 px-0" />
          <p className="max-w-sm text-sm text-muted-foreground">
            A smart layer between citizens and fragmented civic complaint systems.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {homeNavItems.map((item) => (
            <a key={item.link} href={item.link} className="hover:text-foreground">
              {item.name}
            </a>
          ))}
          <Link href="/sign-in" className="hover:text-foreground">
            Sign in
          </Link>
        </nav>
      </div>
      <Separator className="mx-auto mt-8 max-w-6xl" />
      <p className="mx-auto mt-6 max-w-6xl px-4 text-xs text-muted-foreground">
        CivicResolve does not replace official government portals. It helps you use
        them.
      </p>
    </footer>
  );
}
