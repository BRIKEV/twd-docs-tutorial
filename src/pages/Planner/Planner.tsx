import { useState } from "react";
import { useLoaderData } from "react-router";
import type { RecurrenceRule } from "@/lib/recurrence";
import { loadPlans } from "./loader";
import DatesPreview from "./DatesPreview";
import PlanForm from "./PlanForm";
import PlansTable from "./PlansTable";

export default function Planner() {
  const { plans } = useLoaderData<typeof loadPlans>();
  const [rule, setRule] = useState<RecurrenceRule | null>(null);

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Planner</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Todos that repeat, and the dates they fall on.</p>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <PlanForm onRuleChange={setRule} />
        <div className="space-y-6">
          <DatesPreview rule={rule} />
          <PlansTable plans={plans} />
        </div>
      </div>
    </div>
  );
}
