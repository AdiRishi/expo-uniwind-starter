import { resolveAdaptiveLayout } from "@/lib/hinge";

describe("resolveAdaptiveLayout", () => {
  test("stacks the panes on a phone with no hinge", () => {
    expect(resolveAdaptiveLayout(null, { width: 390, height: 844 })).toBe("stacked");
  });

  test("puts the panes side by side from 600 points wide", () => {
    expect(resolveAdaptiveLayout(null, { width: 599, height: 900 })).toBe("stacked");
    expect(resolveAdaptiveLayout(null, { width: 600, height: 900 })).toBe("side-by-side");
  });

  test("stacks the panes on a closed iPhone Duo's outer screen", () => {
    expect(resolveAdaptiveLayout({ status: "closed", angle: 0 }, { width: 466, height: 678 })).toBe("stacked");
  });

  test("splits a half-open foldable into halves when its hinge runs across the window", () => {
    expect(resolveAdaptiveLayout({ status: "partiallyOpen", angle: 112 }, { width: 669, height: 951 })).toBe(
      "tabletop",
    );
  });

  test("keeps the panes side by side in book posture, where the hinge runs between them", () => {
    expect(resolveAdaptiveLayout({ status: "partiallyOpen", angle: 135 }, { width: 951, height: 669 })).toBe(
      "side-by-side",
    );
  });

  test("keeps an open foldable side by side at any width it reports", () => {
    expect(resolveAdaptiveLayout({ status: "fullyOpen", angle: 180 }, { width: 669, height: 951 })).toBe(
      "side-by-side",
    );
  });
});
