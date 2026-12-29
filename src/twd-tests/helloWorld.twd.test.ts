import { twd, userEvent, screenDom } from "twd-js";
import { describe, it } from "twd-js/runner";

describe("Hello World Page", () => {
  it("should display the welcome title and counter button", async () => {
    await twd.visit("/");
    
    const title = await screenDom.findByText("Welcome to TWD");
    twd.should(title, 'be.visible');
    
    const counterButton = await screenDom.findByText("Count is 0");
    twd.should(counterButton, 'be.visible');
    
    await userEvent.click(counterButton);
    twd.should(counterButton, 'have.text', 'Count is 1');
    
    await userEvent.click(counterButton);
    twd.should(counterButton, 'have.text', 'Count is 2');
    
    await userEvent.click(counterButton);
    twd.should(counterButton, 'have.text', 'Count is 3');
  });

  it("should start the counter again after leaving the page", async () => {
    await twd.visit("/");
    await userEvent.click(await screenDom.findByText("Count is 0"));
    twd.should(await screenDom.findByText("Count is 1"), 'be.visible');

    await twd.visit("/landing-a");
    await screenDom.findByTestId("landing");
    await twd.visit("/");

    twd.should(await screenDom.findByText("Count is 0"), 'be.visible');
  });

  it("should add a note", async () => {
    await twd.visit("/");
    await userEvent.type(await screenDom.findByLabelText("Note"), "Buy oat milk");
    await userEvent.click(await screenDom.findByRole("button", { name: "Add note" }));

    twd.should(await screenDom.findByText("Buy oat milk", { selector: "li" }), 'be.visible');
  });
});

