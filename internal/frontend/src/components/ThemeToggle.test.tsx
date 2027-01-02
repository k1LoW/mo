import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeToggle } from "./ThemeToggle";

function mockSystemTheme(dark: boolean) {
  const media = Object.assign(new EventTarget(), { matches: dark });
  vi.spyOn(window, "matchMedia").mockReturnValue(media as MediaQueryList);
  const setDark = (matches: boolean) => {
    media.matches = matches;
    act(() => {
      media.dispatchEvent(new Event("change"));
    });
  };
  return { media, setDark };
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ThemeToggle", () => {
  it("defaults to System and follows changes without saving the resolved color", () => {
    const { setDark } = mockSystemTheme(true);
    render(<ThemeToggle />);
    expect(window.matchMedia).toHaveBeenCalledWith("(prefers-color-scheme: dark)");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");

    setDark(false);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(localStorage.getItem("mo-theme")).toBe("system");
  });

  it("updates the button label while keeping System selected", async () => {
    const user = userEvent.setup();
    const { setDark } = mockSystemTheme(false);
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Theme: System (Light)" });
    await user.click(button);

    setDark(true);
    expect(button).toHaveAccessibleName("Theme: System (Dark)");
    expect(screen.getByRole("menuitemradio", { checked: true })).toHaveTextContent("System");
  });

  it("unsubscribes from system changes on unmount", () => {
    const { media } = mockSystemTheme(false);
    const add = vi.spyOn(media, "addEventListener");
    const remove = vi.spyOn(media, "removeEventListener");
    const { unmount } = render(<ThemeToggle />);

    expect(add).toHaveBeenCalledWith("change", expect.any(Function));
    unmount();
    expect(remove).toHaveBeenCalledWith("change", add.mock.calls[0][1]);
  });

  it.each(["light", "dark", "sepia"])("keeps the saved %s theme across system changes", (theme) => {
    const { setDark } = mockSystemTheme(theme === "light");
    localStorage.setItem("mo-theme", theme);
    render(<ThemeToggle />);
    expect(document.documentElement).toHaveAttribute("data-theme", theme);
    setDark(true);
    expect(document.documentElement).toHaveAttribute("data-theme", theme);
    setDark(false);
    expect(document.documentElement).toHaveAttribute("data-theme", theme);
    expect(localStorage.getItem("mo-theme")).toBe(theme);
  });

  it.each(["Light", "Dark", "Sepia"])("switches from %s back to System", async (label) => {
    const theme = label.toLowerCase();
    const user = userEvent.setup();
    const { setDark } = mockSystemTheme(false);
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Theme: System (Light)" });

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitemradio", { checked: true })).toHaveTextContent("System");
    await user.click(screen.getByRole("menuitemradio", { name: label }));
    expect(button).toHaveAccessibleName(`Theme: ${label}`);
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(localStorage.getItem("mo-theme")).toBe(theme);
    setDark(true);
    expect(document.documentElement).toHaveAttribute("data-theme", theme);

    await user.click(button);
    expect(screen.getByRole("menuitemradio", { checked: true })).toHaveTextContent(label);
    await user.click(screen.getByRole("menuitemradio", { name: "System" }));
    expect(localStorage.getItem("mo-theme")).toBe("system");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    setDark(false);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
  });

  it("supports keyboard navigation and restores focus on selection and Escape", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Theme: System (Light)" });
    button.focus();
    await user.keyboard("{Enter}{ArrowUp}{Enter}");
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName("Theme: Sepia");
    expect(document.documentElement).toHaveAttribute("data-theme", "sepia");

    await user.keyboard("{Enter}{ArrowDown}");
    expect(screen.getByRole("menuitemradio", { name: "System" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(button).toHaveFocus();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(localStorage.getItem("mo-theme")).toBe("sepia");
  });

  it("dismisses the menu on outside click", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Theme: System (Light)" }));
    await user.click(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
