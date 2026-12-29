import { ActionFunctionArgs, data } from "react-router";
import { createRecurringTodo, deleteRecurringTodo, type NewRecurringTodo } from "@/api/recurringTodos";

// A failed response is returned, not thrown, so the page and the form stay.
// With an error status, React Router does not run the loader again.
const failure = (error: string) => data({ ok: false, message: "", error }, { status: 500 });
const success = (message: string) => data({ ok: true, message, error: "" });

export const planActions = async ({ request }: ActionFunctionArgs) => {
  if (request.method === "DELETE") {
    const formData = await request.formData();
    try {
      await deleteRecurringTodo(formData.get("id") as string);
    } catch {
      return failure("The plan could not be deleted. Please try again.");
    }
    return success("");
  }

  const plan: NewRecurringTodo = await request.json();
  try {
    await createRecurringTodo(plan);
  } catch {
    return failure("The plan could not be saved. Your changes are still here, so you can try again.");
  }
  return success(`“${plan.title}” is in your plans.`);
};
