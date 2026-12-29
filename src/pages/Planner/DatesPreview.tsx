import {
  daysBetween, describeRule, formatDate, formatWeekday, nextDates, type RecurrenceRule,
} from "@/lib/recurrence";

const SHOWN = 6;

const isReady = (rule: RecurrenceRule) =>
  rule.startDate !== "" && (rule.frequency !== "weekly" || rule.weekdays.length > 0);

export default function DatesPreview({ rule }: { rule: RecurrenceRule | null }) {
  const ready = rule !== null && isReady(rule);
  const asksForDays = !rule || rule.frequency === "weekly";
  // One more than shown, to know if the plan goes on
  const dates = ready ? nextDates(rule, SHOWN + 1) : [];
  const shown = dates.slice(0, SHOWN);

  return (
    <section aria-labelledby="preview-title" className="rounded-xl border bg-card px-6 py-5">
      <h2 id="preview-title" className="font-semibold">Preview</h2>
      <p aria-live="polite" className="mt-1 text-sm text-muted-foreground">
        {!ready && `Choose ${asksForDays ? "the days and a" : "a"} start date to see when it falls.`}
        {ready && shown.length === 0 && "No dates match this plan."}
        {ready && shown.length > 0 &&
          `${describeRule(rule)}. ${dates.length > SHOWN ? `The first ${SHOWN} dates:` : `${shown.length} date(s) in total:`}`}
      </p>
      {shown.length > 0 && (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="py-1.5 font-medium">Day</th>
              <th scope="col" className="py-1.5 font-medium">Date</th>
              <th scope="col" className="py-1.5 text-right font-medium">Since the last one</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((date, index) => (
              <tr key={date} className="animate-in border-b fade-in duration-500 last:border-0 motion-reduce:animate-none">
                <td className="py-1.5">{formatWeekday(date)}</td>
                <td className="py-1.5 font-medium tabular-nums">{formatDate(date)}</td>
                <td className="py-1.5 text-right text-muted-foreground tabular-nums">
                  {index === 0 ? "First" : `${daysBetween(shown[index - 1], date)} day(s)`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
