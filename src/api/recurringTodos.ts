import { api } from "./client";
import type { RecurrenceRule } from "@/lib/recurrence";

export type NewRecurringTodo = RecurrenceRule & { title: string };
export type RecurringTodo = NewRecurringTodo & { id: string };

export const fetchRecurringTodos = async () => {
  const response = await api.get<RecurringTodo[]>("/recurring-todos");
  return response.data;
};

export const createRecurringTodo = async (todo: NewRecurringTodo) => {
  const response = await api.post<RecurringTodo>("/recurring-todos", todo);
  return response.data;
};

export const deleteRecurringTodo = async (id: string) => {
  await api.delete(`/recurring-todos/${id}`);
};
