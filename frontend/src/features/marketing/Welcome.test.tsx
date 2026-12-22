// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { Welcome } from "./Welcome";

vi.mock("../../shared/ui/LightField", () => ({ LightField: () => null }));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
    callback(0),
  );
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

it("shares sample answers between the orbit and practice tab without opening an account", () => {
  const navigate = vi.fn();
  render(<Welcome navigate={navigate} signedIn={false} />);
  const question = screen.getByRole("button", {
    name: "Question 3, unanswered",
  });
  fireEvent.click(question);
  const preview = screen.getByRole("region", {
    name: "Sample quiz on cloud computing",
  });
  fireEvent.click(
    within(preview).getByRole("button", { name: /Persistent storage/ }),
  );
  expect(within(preview).getByRole("status").textContent).toContain("Correct.");
  expect(question.dataset.answered).toBe("true");
  fireEvent.keyDown(preview, { key: "Escape" });
  expect(
    screen.queryByRole("region", { name: "Sample quiz on cloud computing" }),
  ).toBeNull();
  expect(
    screen
      .getByRole("button", { name: "Question 1, unanswered" })
      .getAttribute("aria-current"),
  ).toBe("step");
  fireEvent.keyDown(screen.getByRole("tab", { name: /Summary/ }), {
    key: "ArrowRight",
  });
  const panel = screen.getByRole("tabpanel");
  expect(
    within(panel)
      .getByRole("button", { name: /Persistent storage/ })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: /Resume/ }));
  expect(
    screen.getByRole("region", { name: "Sample quiz on cloud computing" })
      .textContent,
  ).toContain("Question 1 of 8");
  expect(navigate).not.toHaveBeenCalled();
});

it("updates the round-robin schedule and switch count when the time slice changes", () => {
  render(<Welcome navigate={vi.fn()} signedIn={false} />);
  const order = screen.getByRole("list", { name: "Execution order" });
  expect(within(order).getAllByRole("listitem")).toHaveLength(6);
  expect(screen.getByText(/5 job switches in 10 ms/)).toBeTruthy();
  fireEvent.change(screen.getByRole("slider", { name: "Time slice" }), {
    target: { value: "5" },
  });
  expect(
    within(order)
      .getAllByRole("listitem")
      .map((li) => li.textContent),
  ).toEqual([
    "A for 5 milliseconds",
    "B for 3 milliseconds",
    "C for 2 milliseconds",
  ]);
  expect(screen.getByText(/2 job switches in 10 ms/)).toBeTruthy();
});

it("shows the selected topic and page in the public lecture example", () => {
  render(<Welcome navigate={vi.fn()} signedIn={false} />);
  const sample = within(screen.getByRole("region", { name: /Find the line/ }));
  fireEvent.click(sample.getByRole("button", { name: /Ready queue/ }));
  expect(sample.getByText(/scheduler selects a runnable process/).tagName).toBe(
    "MARK",
  );
  expect(
    sample
      .getByRole("button", { name: "Previous sample page" })
      .hasAttribute("disabled"),
  ).toBe(true);
  fireEvent.click(sample.getByRole("button", { name: "Next sample page" }));
  expect(
    sample
      .getByRole("button", { name: /Time slice/ })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  expect(sample.getByText("Page 2 of 3")).toBeTruthy();
});
