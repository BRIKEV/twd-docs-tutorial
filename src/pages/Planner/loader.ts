import { fetchRecurringTodos } from "@/api/recurringTodos";

export const loadPlans = async () => {
  const plans = await fetchRecurringTodos();
  return { plans };
};
