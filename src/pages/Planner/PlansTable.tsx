import { useFetcher } from "react-router";
import type { RecurringTodo } from "@/api/recurringTodos";
import { Button } from "@/components/ui/button";
import { describeRule, formatDate } from "@/lib/recurrence";
import { planActions } from "./action";

function PlanRow({ plan }: { plan: RecurringTodo }) {
  const fetcher = useFetcher<typeof planActions>();
  const isDeleting = fetcher.state !== "idle";

  return (
    <tr className="border-b align-top last:border-0">
      <th scope="row" className="py-2.5 pr-4 text-left font-medium">{plan.title}</th>
      <td className="py-2.5 pr-4">
        {describeRule(plan)}
        <span className="block text-muted-foreground">
          {plan.endDate
            ? `${formatDate(plan.startDate)} to ${formatDate(plan.endDate)}`
            : `From ${formatDate(plan.startDate)}`}
        </span>
        {!isDeleting && fetcher.data?.error && (
          <span role="alert" className="block text-destructive">{fetcher.data.error}</span>
        )}
      </td>
      <td className="py-2.5 text-right">
        <fetcher.Form method="DELETE" action="/planner">
          <input type="hidden" name="id" value={plan.id} />
          <Button type="submit" variant="destructive" size="sm" disabled={isDeleting} aria-label={`Delete ${plan.title}`}>
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </fetcher.Form>
      </td>
    </tr>
  );
}

export default function PlansTable({ plans }: { plans: RecurringTodo[] }) {
  return (
    <section aria-labelledby="plans-title" className="rounded-xl border bg-card px-6 py-5">
      <h2 id="plans-title" className="font-semibold">Your plans</h2>
      {plans.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">Nothing repeats yet. Save your first plan.</p>
      ) : (
        <table className="mt-2 w-full text-sm">
          <thead className="sr-only">
            <tr>
              <th scope="col">Title</th>
              <th scope="col">Repeats</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((plan) => <PlanRow key={plan.id} plan={plan} />)}
          </tbody>
        </table>
      )}
    </section>
  );
}
