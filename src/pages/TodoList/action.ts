import { ActionFunctionArgs, data } from "react-router";
import { createTodo, deleteTodo } from "@/api/todos";

interface NewTodo {
  title: string;
  description: string;
  date: string;
}

// A failed response is returned, not thrown, so the page and the form stay.
// With an error status, React Router does not run the loader again.
const failure = (error: string) => data({ ok: false, error }, { status: 500 });
const success = () => data({ ok: true, error: "" });

export const todoActions = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData();
  const method = request.method.toUpperCase();

  const handlers: Record<string, () => Promise<ReturnType<typeof failure>>> = {
    POST: async () => {
      const newTodo: NewTodo = {
        title: formData.get('title') as string,
        description: formData.get('description') as string,
        date: formData.get('date') as string,
      };
      try {
        await createTodo(newTodo);
      } catch {
        return failure("The todo could not be created. Please try again.");
      }
      return success();
    },
    DELETE: async () => {
      const id = formData.get("id") as string;
      try {
        await deleteTodo(id);
      } catch {
        return failure("The todo could not be deleted. Please try again.");
      }
      return success();
    },
  };

  if (handlers[method]) {
    return handlers[method]();
  }

  return null;
};

