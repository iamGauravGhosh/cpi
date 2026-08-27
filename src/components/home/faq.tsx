const faqs = [
  {
    value: "replace",
    question: "Does CivicResolve replace government portals?",
    answer:
      "No. It is a smart layer between citizens and existing systems. You still file through the official channel — CivicResolve finds that channel, drafts the complaint, and keeps a personal record of what happens next.",
  },
  {
    value: "track",
    question: "How does tracking work if I file elsewhere?",
    answer:
      "After you submit the official complaint, save the reference number in CivicResolve. Your dashboard then shows status, days pending, and when escalation becomes appropriate — even if the filings live on different portals.",
  },
  {
    value: "escalate",
    question: "When should I escalate?",
    answer:
      "When the prescribed waiting period has passed with no resolution. CivicResolve shows the next authority, a suggested timeline, and a ready-to-edit escalation letter. If it is still stuck, it can point you to the right grievance, appeal, or RTI path.",
  },
  {
    value: "map",
    question: "What is the public civic issue map?",
    answer:
      "Reported public issues can appear on a neighbourhood map. Neighbours can mark that the same problem affects them, so recurring potholes, garbage piles, and dark streets become visible as community-level failures — not isolated tickets.",
  },
];

export function HomeFaq() {
  return (
    <div className="divide-y">
      {faqs.map((item) => (
        <details key={item.value} className="group py-3">
          <summary className="cursor-pointer list-none font-medium marker:content-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-3">
              {item.question}
              <span
                aria-hidden="true"
                className="text-muted-foreground transition-transform group-open:rotate-45"
              >
                +
              </span>
            </span>
          </summary>
          <p className="mt-2 pr-8 text-sm leading-relaxed text-muted-foreground">
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  );
}
