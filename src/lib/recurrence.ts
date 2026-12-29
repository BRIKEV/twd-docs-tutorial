export type Frequency = "daily" | "weekly" | "monthly";

export type RecurrenceRule = {
  frequency: Frequency;
  /** Every N days, weeks or months. */
  interval: number;
  /** 1 is Monday and 7 is Sunday. Only for weekly rules. */
  weekdays: number[];
  /** 1 to 31. Months without that day are skipped. Only for monthly rules. */
  monthDay: number | null;
  /** ISO dates, such as 2027-01-04. */
  startDate: string;
  endDate: string | null;
};

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const DAY = 24 * 60 * 60 * 1000;
// Enough steps to reach any date of a valid rule, and a stop for the rules
// that never match, such as 30 February every 12 months.
const MAX_STEPS = 400;

// Everything is in UTC, so no time zone or clock change can move a date.
const parse = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (time: number) => new Date(time).toISOString().slice(0, 10);

function* candidates(rule: RecurrenceRule): Generator<string> {
  const start = parse(rule.startDate);

  for (let step = 0; step < MAX_STEPS; step++) {
    if (rule.frequency === "daily") {
      yield toIso(start.getTime() + step * rule.interval * DAY);
    } else if (rule.frequency === "weekly") {
      const monday = start.getTime() - ((start.getUTCDay() + 6) % 7) * DAY;
      for (const weekday of [...rule.weekdays].sort()) {
        yield toIso(monday + (step * rule.interval * 7 + weekday - 1) * DAY);
      }
    } else if (rule.monthDay) {
      const month = start.getUTCMonth() + step * rule.interval;
      const date = new Date(Date.UTC(start.getUTCFullYear(), month, rule.monthDay));
      // 31 April becomes 1 May, so another month means the day does not exist
      if (date.getUTCMonth() === month % 12) yield toIso(date.getTime());
    }
  }
}

/** The first dates of a rule, as ISO strings. */
export function nextDates(rule: RecurrenceRule, limit: number): string[] {
  const dates: string[] = [];
  if (!rule.startDate || !(rule.interval >= 1)) return dates;

  for (const date of candidates(rule)) {
    if (rule.endDate && date > rule.endDate) break;
    if (date >= rule.startDate) dates.push(date);
    if (dates.length === limit) break;
  }
  return dates;
}

export const daysBetween = (from: string, to: string) =>
  Math.round((parse(to).getTime() - parse(from).getTime()) / DAY);

export const formatDate = (iso: string) =>
  parse(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatWeekday = (iso: string) => WEEKDAYS[(parse(iso).getUTCDay() + 6) % 7];

const joinWords = (words: string[]) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;

/** "Every 2 weeks on Monday and Friday" */
export function describeRule({ frequency, interval, weekdays, monthDay }: RecurrenceRule): string {
  const unit = { daily: "day", weekly: "week", monthly: "month" }[frequency];
  const every = interval === 1 ? `Every ${unit}` : `Every ${interval} ${unit}s`;

  if (frequency === "weekly") {
    return `${every} on ${joinWords([...weekdays].sort().map((day) => WEEKDAYS[day - 1]))}`;
  }
  return frequency === "monthly" ? `${every} on day ${monthDay}` : every;
}
