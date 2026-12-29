import { render, screen, cleanup } from '@testing-library/react'
import { twd, userEvent } from "twd-js";
import { describe, it, beforeEach, afterEach } from "twd-js/runner";
import Helloworld from "../pages/Helloworld/Helloworld";

// Mounts one component with React Testing Library, on a route with no other
// content, instead of visiting the page that uses it.
describe("Hello World Component", () => {
  beforeEach(() => {
    cleanup();
  });

  afterEach(() => {
    cleanup();
  });

  it("should display the welcome title and counter button", async () => {
    await twd.visit("/testin-library");
    render(<Helloworld />);
    twd.should(screen.getByText("Welcome to TWD"), 'be.visible');

    const counterButton = screen.getByRole("button", { name: "Count is 0" });
    await userEvent.click(counterButton);
    twd.should(counterButton, 'have.text', 'Count is 1');
  });
});
