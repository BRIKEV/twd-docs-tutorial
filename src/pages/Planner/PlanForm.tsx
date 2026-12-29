import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useFetcher } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { nextDates, WEEKDAYS, type Frequency, type RecurrenceRule } from "@/lib/recurrence";
import { planActions } from "./action";

interface PlanValues {
  title: string;
  frequency: Frequency;
  interval: number;
  weekdays: string[]; // values of the checkboxes
  monthDay: number;
  startDate: string;
  hasEnd: boolean;
  endDate: string;
}

const DEFAULTS: PlanValues = {
  title: "",
  frequency: "weekly",
  interval: 1,
  weekdays: [],
  monthDay: 1,
  startDate: "",
  hasEnd: false,
  endDate: "",
};

const FREQUENCIES = [
  { value: "daily", label: "Daily", unit: "days" },
  { value: "weekly", label: "Weekly", unit: "weeks" },
  { value: "monthly", label: "Monthly", unit: "months" },
];

const CHIP =
  "block cursor-pointer rounded-md border border-input px-2 py-1.5 text-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground peer-checked:border-brand peer-checked:bg-accent peer-checked:text-accent-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50";

// Only the fields of the chosen frequency count, whatever the others keep.
const toRule = (values: PlanValues): RecurrenceRule => ({
  frequency: values.frequency,
  interval: values.interval,
  weekdays: values.frequency === "weekly" ? values.weekdays.map(Number).sort() : [],
  monthDay: values.frequency === "monthly" ? values.monthDay : null,
  startDate: values.startDate,
  endDate: values.hasEnd && values.endDate ? values.endDate : null,
});

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} className="mt-1.5 text-sm text-destructive">{message}</p> : null;
}

export default function PlanForm({ onRuleChange }: { onRuleChange: (rule: RecurrenceRule) => void }) {
  const fetcher = useFetcher<typeof planActions>();
  const {
    register,
    handleSubmit,
    reset,
    subscribe,
    getValues,
    control,
    formState: { errors },
  } = useForm<PlanValues>({ defaultValues: DEFAULTS });
  const [frequency, hasEnd] = useWatch({ control, name: ["frequency", "hasEnd"] });
  const isSaving = fetcher.state !== "idle";

  // Tell the preview about each change, without rendering the form again.
  useEffect(
    () => subscribe({ formState: { values: true }, callback: ({ values }) => onRuleChange(toRule(values)) }),
    [subscribe, onRuleChange]
  );

  // Clear the form only when the plan was saved, so a failure loses nothing.
  useEffect(() => {
    if (fetcher.data?.ok) reset();
  }, [fetcher.data, reset]);

  const onSubmit = (values: PlanValues) =>
    fetcher.submit(
      { title: values.title.trim(), ...toRule(values) },
      { method: "POST", action: "/planner", encType: "application/json" }
    );

  const validateEnd = (endDate: string) => {
    const rule = toRule(getValues());
    if (!rule.startDate) return true;
    if (endDate < rule.startDate) return "The end date is before the start date";
    return nextDates(rule, 1).length > 0 || "No date matches before the end date";
  };

  return (
    <Card className="py-5">
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate aria-label="New plan" className="space-y-5">
          <div>
            <Label htmlFor="title" className="mb-2">Title</Label>
            <Input
              id="title"
              placeholder="What do you need to do?"
              aria-invalid={!!errors.title}
              aria-describedby="title-error"
              {...register("title", { validate: (title) => !!title.trim() || "Title is required" })}
            />
            <FieldError id="title-error" message={errors.title?.message} />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Repeat</legend>
            <div className="grid grid-cols-3 gap-2">
              {FREQUENCIES.map(({ value, label }) => (
                <label key={value}>
                  <input type="radio" value={value} className="peer sr-only" {...register("frequency")} />
                  <span className={CHIP}>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <div className="flex items-center gap-3">
              <Label htmlFor="interval">Every</Label>
              <Input
                id="interval"
                type="number"
                min={1}
                max={30}
                className="w-20"
                aria-invalid={!!errors.interval}
                aria-describedby="interval-unit interval-error"
                {...register("interval", {
                  valueAsNumber: true,
                  validate: (interval) =>
                    (Number.isInteger(interval) && interval >= 1 && interval <= 30) || "Use a number from 1 to 30",
                })}
              />
              <span id="interval-unit" className="text-sm text-muted-foreground">
                {FREQUENCIES.find(({ value }) => value === frequency)?.unit}
              </span>
            </div>
            <FieldError id="interval-error" message={errors.interval?.message} />
          </div>

          {frequency === "weekly" && (
            <fieldset aria-describedby="weekdays-error">
              <legend className="mb-2 text-sm font-medium">On these days</legend>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAYS.map((name, index) => (
                  <label key={name}>
                    <input
                      type="checkbox"
                      value={index + 1}
                      aria-label={name}
                      className="peer sr-only"
                      {...register("weekdays", { validate: (days) => days.length > 0 || "Pick at least one day" })}
                    />
                    <span className={`${CHIP} px-0`}>{name.slice(0, 3)}</span>
                  </label>
                ))}
              </div>
              <FieldError id="weekdays-error" message={errors.weekdays?.message} />
            </fieldset>
          )}

          {frequency === "monthly" && (
            <div>
              <div className="flex items-center gap-3">
                <Label htmlFor="monthDay">Day of the month</Label>
                <Input
                  id="monthDay"
                  type="number"
                  min={1}
                  max={31}
                  className="w-20"
                  aria-invalid={!!errors.monthDay}
                  aria-describedby="monthDay-hint monthDay-error"
                  {...register("monthDay", {
                    valueAsNumber: true,
                    validate: (day) => (Number.isInteger(day) && day >= 1 && day <= 31) || "Use a day from 1 to 31",
                  })}
                />
              </div>
              <p id="monthDay-hint" className="mt-1.5 text-xs text-muted-foreground">
                Months without that day are skipped.
              </p>
              <FieldError id="monthDay-error" message={errors.monthDay?.message} />
            </div>
          )}

          <div>
            <Label htmlFor="startDate" className="mb-2">Start date</Label>
            <Input
              id="startDate"
              type="date"
              aria-invalid={!!errors.startDate}
              aria-describedby="startDate-error"
              {...register("startDate", { required: "Start date is required" })}
            />
            <FieldError id="startDate-error" message={errors.startDate?.message} />
          </div>

          <div>
            <label className="flex w-fit items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="size-4 accent-brand" {...register("hasEnd")} />
              It ends on a date
            </label>
            {hasEnd && (
              <div className="mt-3">
                <Label htmlFor="endDate" className="mb-2">End date</Label>
                <Input
                  id="endDate"
                  type="date"
                  aria-invalid={!!errors.endDate}
                  aria-describedby="endDate-error"
                  {...register("endDate", { required: "End date is required", validate: validateEnd })}
                />
                <FieldError id="endDate-error" message={errors.endDate?.message} />
              </div>
            )}
          </div>

          {!isSaving && fetcher.data?.error && (
            <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              {fetcher.data.error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={isSaving}>
            {isSaving ? "Saving..." : "Save plan"}
          </Button>
          <p role="status" className="text-center text-sm text-brand empty:hidden">
            {!isSaving && fetcher.data?.message}
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
