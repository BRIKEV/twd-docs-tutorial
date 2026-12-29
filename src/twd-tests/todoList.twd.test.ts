import { twd, expect, userEvent, screenDom } from "twd-js";
import { describe, it, beforeEach } from "twd-js/runner";
import type { Todo } from "@/api/todos";
import todoListMock from "./mocks/todoList.json";

const newTodo = {
  title: "Test Todo",
  description: "Test Description",
  date: "2024-12-20",
};

const mockTodoList = (todos: Todo[]) =>
  twd.mockRequest("getTodoList", {
    method: "GET",
    url: "/api/todos",
    response: todos,
    status: 200,
  });

const fillForm = async () => {
  await userEvent.type(await screenDom.findByLabelText("Title"), newTodo.title);
  await userEvent.type(await screenDom.findByLabelText("Description"), newTodo.description);
  await userEvent.type(await screenDom.findByLabelText("Date"), newTodo.date);
};

describe("Todo List Page", () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    twd.clearComponentMocks();
  });

  it("should display the todo list", async () => {
    await mockTodoList(todoListMock);
    await twd.visit("/todos");
    await twd.waitForRequest("getTodoList");

    twd.should(await screenDom.findByText("Learn TWD"), "be.visible");
    twd.should(await screenDom.findByText("Build Todo App"), "be.visible");
    twd.should(await screenDom.findByText("Understand how to use TWD for testing web applications"), "be.visible");
    twd.should(await screenDom.findByText("Create a todo list application to demonstrate TWD features"), "be.visible");
    twd.should(await screenDom.findByText("Date: 2024-12-20"), "be.visible");
    twd.should(await screenDom.findByText("Date: 2024-12-25"), "be.visible");
  });

  it("should create a todo", async () => {
    await twd.mockRequest("createTodo", {
      method: "POST",
      url: "/api/todos",
      response: { id: "3", ...newTodo },
      status: 201,
    });
    await mockTodoList([]);
    await twd.visit("/todos");
    twd.should(await screenDom.findByText("No todos yet. Create one above!"), "be.visible");

    await fillForm();

    // The loader runs again after the action, so change the list before submitting
    await mockTodoList([{ id: "3", ...newTodo }]);
    await userEvent.click(await screenDom.findByRole("button", { name: "Create Todo" }));

    const rule = await twd.waitForRequest("createTodo");
    expect(rule.request).to.deep.equal(newTodo);

    twd.should(await screenDom.findByText("Test Todo"), "be.visible");
    twd.should(await screenDom.findByLabelText("Title"), "have.value", "");
  });

  it("should ask for the missing fields", async () => {
    await mockTodoList([]);
    await twd.visit("/todos");
    await userEvent.click(await screenDom.findByRole("button", { name: "Create Todo" }));

    twd.should(await screenDom.findByText("Title is required"), "be.visible");
    twd.should(await screenDom.findByText("Description is required"), "be.visible");
    twd.should(await screenDom.findByText("Date is required"), "be.visible");
  });

  it("should keep the form when the todo cannot be created", async () => {
    await twd.mockRequest("createTodo", {
      method: "POST",
      url: "/api/todos",
      response: { message: "Server error" },
      status: 500,
    });
    await mockTodoList(todoListMock);
    await twd.visit("/todos");
    await fillForm();
    await userEvent.click(await screenDom.findByRole("button", { name: "Create Todo" }));

    const alert = await screenDom.findByRole("alert");
    twd.should(alert, "have.text", "The todo could not be created. Please try again.");
    twd.should(await screenDom.findByLabelText("Title"), "have.value", "Test Todo");
    // Nothing changed, so React Router did not run the loader again
    expect(twd.getRequestCount("getTodoList")).to.equal(1);
  });

  it("should delete a todo", async () => {
    await twd.mockRequest("deleteTodo", {
      method: "DELETE",
      url: "/api/todos/1",
      response: {},
      status: 200,
    });
    await mockTodoList(todoListMock);
    await twd.visit("/todos");
    const deleteButtons = await screenDom.findAllByRole("button", { name: "Delete" });

    await mockTodoList(todoListMock.filter((todo) => todo.id !== "1"));
    await userEvent.click(deleteButtons[0]);
    await twd.waitForRequest("deleteTodo");

    await twd.waitFor(() => expect(screenDom.queryByText("Learn TWD")).to.equal(null));
    twd.should(await screenDom.findByText("Build Todo App"), "be.visible");
  });

  it("should recover when the list cannot be loaded", async () => {
    await twd.mockRequest("getTodoList", {
      method: "GET",
      url: "/api/todos",
      response: { message: "Server error" },
      status: 500,
    });
    await twd.visit("/todos");
    twd.should(await screenDom.findByText("This page could not be loaded"), "be.visible");

    await mockTodoList(todoListMock);
    await userEvent.click(await screenDom.findByRole("button", { name: "Try again" }));

    twd.should(await screenDom.findByText("Learn TWD"), "be.visible");
  });
});
