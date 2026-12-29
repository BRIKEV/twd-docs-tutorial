import { useFetcher } from "react-router";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Todo } from "@/api/todos";
import { todoActions } from "./action";

interface TodoItemProps {
  todo: Todo;
}

export default function TodoItem({ todo }: TodoItemProps) {
  const deleteFetcher = useFetcher<typeof todoActions>();
  const isDeleting = deleteFetcher.state === "submitting" || deleteFetcher.state === "loading";

  return (
    <Card data-testid="todo-item" className="gap-4 py-5">
      <CardHeader>
        <CardTitle id={`todo-${todo.id}`} data-testid={`todo-title-${todo.id}`}>{todo.title}</CardTitle>
        <CardDescription data-testid={`todo-description-${todo.id}`}>{todo.description}</CardDescription>
      </CardHeader>
      <CardFooter className="flex justify-between items-center gap-4">
        <span className="text-sm text-muted-foreground" data-testid={`todo-date-${todo.id}`}>
          Date: {todo.date}
        </span>
        <deleteFetcher.Form method="DELETE" action="/todos">
          <input type="hidden" name="id" value={todo.id} />
          <Button
            type="submit"
            variant="destructive"
            size="sm"
            disabled={isDeleting}
            aria-describedby={`todo-${todo.id}`}
            data-testid={`delete-todo-${todo.id}`}
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </deleteFetcher.Form>
      </CardFooter>
      {!isDeleting && deleteFetcher.data?.error && (
        <p role="alert" className="px-6 text-sm text-destructive">{deleteFetcher.data.error}</p>
      )}
    </Card>
  );
}

