import { twd, expect, userEvent, screenDom } from "twd-js";
import { describe, it, beforeEach } from "twd-js/runner";
import type { NewRecurringTodo, RecurringTodo } from "@/api/recurringTodos";
import plansMock from "./mocks/recurringTodos.json";

const plans = plansMock as RecurringTodo[];

const gymPlan: NewRecurringTodo = {
  title: "Go to the gym",
  frequency: "weekly",
  interval: 1,
  weekdays: [1, 3, 5],
  monthDay: null,
  startDate: "2027-01-05",
  endDate: null,
};

const mockPlans = (response: RecurringTodo[]) =>
  twd.mockRequest("getPlans", {
    method: "GET",
    url: "/api/recurring-todos",
    response,
    status: 200,
  });

const mockSavedPlan = () =>
  twd.mockRequest("createPlan", {
    method: "POST",
    url: "/api/recurring-todos",
    response: { id: "3", ...gymPlan },
    status: 201,
  });

const choose = async (role: "radio" | "checkbox", name: string) =>
  userEvent.click(await screenDom.findByRole(role, { name }));

const retype = async (label: string, text: string) => {
  const input = await screenDom.findByLabelText(label);
  await userEvent.clear(input);
  await userEvent.type(input, text);
};

const clickSave = async () =>
  userEvent.click(await screenDom.findByRole("button", { name: "Save plan" }));

const fillGymPlan = async () => {
  await userEvent.type(await screenDom.findByLabelText("Title"), gymPlan.title);
  await choose("checkbox", "Monday");
  await choose("checkbox", "Wednesday");
  await choose("checkbox", "Friday");
  await userEvent.type(await screenDom.findByLabelText("Start date"), gymPlan.startDate);
};

// The dates of the preview, once the first one is there
const previewFrom = async (firstDate: string) => {
  const cell = await screenDom.findByRole("cell", { name: firstDate });
  const rows = [...cell.closest("tbody")!.rows];
  return rows.map((row) => row.cells[1].textContent);
};

describe("Planner Page", () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    twd.clearComponentMocks();
  });

  it("should plan a weekly todo and preview its dates", async () => {
    await mockSavedPlan();
    await mockPlans(plans);
    await twd.visit("/planner");
    await fillGymPlan();

    // 5 January is a Tuesday, so the first date is the day after
    expect(await previewFrom("6 Jan 2027")).to.deep.equal([
      "6 Jan 2027", "8 Jan 2027", "11 Jan 2027", "13 Jan 2027", "15 Jan 2027", "18 Jan 2027",
    ]);

    // The loader runs again after the action, so change the list before saving
    await mockPlans([...plans, { id: "3", ...gymPlan }]);
    await clickSave();

    const rule = await twd.waitForRequest("createPlan");
    expect(rule.request).to.deep.equal(gymPlan);
    twd.should(await screenDom.findByRole("rowheader", { name: "Go to the gym" }), "be.visible");
    twd.should(await screenDom.findByText("“Go to the gym” is in your plans."), "be.visible");
    twd.should(await screenDom.findByLabelText("Title"), "have.value", "");
    twd.should(await screenDom.findByText("Choose the days and a start date to see when it falls."), "be.visible");
  });

  it("should change the fields and the dates with the frequency", async () => {
    await mockPlans(plans);
    await twd.visit("/planner");
    await userEvent.type(await screenDom.findByLabelText("Start date"), "2027-01-01");

    await choose("radio", "Daily");
    expect(screenDom.queryByRole("checkbox", { name: "Monday" })).to.equal(null);
    await retype("Every", "10");
    twd.should(await screenDom.findByText("Every 10 days. The first 6 dates:"), "be.visible");
    expect(await previewFrom("11 Jan 2027")).to.include("20 Feb 2027");

    await choose("radio", "Monthly");
    await retype("Every", "1");
    await retype("Day of the month", "31");
    expect(await previewFrom("31 Jan 2027")).to.deep.equal([
      "31 Jan 2027", "31 Mar 2027", "31 May 2027", "31 Jul 2027", "31 Aug 2027", "31 Oct 2027",
    ]);

    await choose("checkbox", "It ends on a date");
    await userEvent.type(await screenDom.findByLabelText("End date"), "2027-06-30");
    twd.should(await screenDom.findByText("Every month on day 31. 3 date(s) in total:"), "be.visible");
  });

  it("should ask for what is missing before saving", async () => {
    await mockSavedPlan();
    await mockPlans(plans);
    await twd.visit("/planner");
    await clickSave();
    twd.should(await screenDom.findByText("Title is required"), "be.visible");
    twd.should(await screenDom.findByText("Pick at least one day"), "be.visible");
    twd.should(await screenDom.findByText("Start date is required"), "be.visible");

    await fillGymPlan();
    await choose("checkbox", "It ends on a date");
    const endDate = await screenDom.findByLabelText("End date");
    await userEvent.type(endDate, "2027-01-04");
    await clickSave();
    twd.should(await screenDom.findByText("The end date is before the start date"), "be.visible");

    // The start is a Tuesday, and the plan has no Tuesdays
    await retype("End date", "2027-01-05");
    twd.should(await screenDom.findByText("No date matches before the end date"), "be.visible");
    twd.should(await screenDom.findByText("No dates match this plan."), "be.visible");
    expect(twd.getRequestCount("createPlan")).to.equal(0);
  });

  it("should keep the plan when saving fails and save it on the retry", async () => {
    await twd.mockRequest("createPlan", {
      method: "POST",
      url: "/api/recurring-todos",
      response: { message: "Server error" },
      status: 500,
    });
    await mockPlans([]);
    await twd.visit("/planner");
    twd.should(await screenDom.findByText("Nothing repeats yet. Save your first plan."), "be.visible");
    await fillGymPlan();
    await clickSave();

    const alert = await screenDom.findByRole("alert");
    twd.should(alert, "contain.text", "The plan could not be saved.");
    await userEvent.hover(alert);
    twd.should(await screenDom.findByLabelText("Title"), "have.value", "Go to the gym");
    twd.should(await screenDom.findByRole("checkbox", { name: "Friday" }), "be.checked");

    await mockSavedPlan();
    await mockPlans([{ id: "3", ...gymPlan }]);
    await clickSave();
    twd.should(await screenDom.findByRole("rowheader", { name: "Go to the gym" }), "be.visible");
    expect(screenDom.queryByRole("alert")).to.equal(null);
  });

  it("should delete a plan", async () => {
    await twd.mockRequest("deletePlan", {
      method: "DELETE",
      url: "/api/recurring-todos/1",
      response: {},
      status: 200,
    });
    await mockPlans(plans);
    await twd.visit("/planner");
    const deleteButton = await screenDom.findByRole("button", { name: "Delete Water the plants" });

    await mockPlans(plans.slice(1));
    await userEvent.click(deleteButton);
    await twd.waitForRequest("deletePlan");

    await twd.waitFor(() => expect(screenDom.queryByText("Water the plants")).to.equal(null));
    twd.should(await screenDom.findByRole("rowheader", { name: "Pay the rent" }), "be.visible");
  });
});
