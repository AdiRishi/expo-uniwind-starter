import { resolveAdaptiveLayout, resolvePosture } from "@/lib/hinge";

describe("hinge layout resolution", () => {
  test("treats a standard phone with no hinge as flat and compact", () => {
    expect(resolveAdaptiveLayout(null, { width: 390, height: 844 })).toEqual({
      hinge: null,
      posture: "flat",
      layoutMode: "compact",
      isFoldable: false,
      isHalfFolded: false,
      width: 390,
      height: 844,
    });
  });

  test("switches a tablet with no hinge to split layout at 600 px and above", () => {
    const layout = resolveAdaptiveLayout(null, { width: 820, height: 1180 });
    expect(layout.posture).toBe("flat");
    expect(layout.layoutMode).toBe("split");
    expect(layout.isFoldable).toBe(false);
  });

  test("treats a closed iPhone Duo outer screen as closed and compact", () => {
    const layout = resolveAdaptiveLayout({ status: "closed", angle: 0 }, { width: 466, height: 678 });
    expect(layout.posture).toBe("closed");
    expect(layout.layoutMode).toBe("compact");
    expect(layout.isFoldable).toBe(true);
    expect(layout.isHalfFolded).toBe(false);
  });

  test("detects a closed Android foldable from an unknown status near zero degrees", () => {
    expect(resolvePosture({ status: "unknown", angle: 8 }, { width: 412, height: 700 })).toBe("closed");
    expect(resolvePosture({ status: "unknown", angle: 180 }, { width: 841, height: 700 })).toBe("flat");
  });

  test("resolves a half-folded portrait inner canvas to tabletop mode", () => {
    const layout = resolveAdaptiveLayout({ status: "partiallyOpen", angle: 112 }, { width: 669, height: 951 });
    expect(layout.posture).toBe("tabletop");
    expect(layout.layoutMode).toBe("tabletop");
    expect(layout.isHalfFolded).toBe(true);
  });

  test("resolves a half-folded landscape inner canvas to book mode", () => {
    const layout = resolveAdaptiveLayout({ status: "partiallyOpen", angle: 135 }, { width: 951, height: 669 });
    expect(layout.posture).toBe("book");
    expect(layout.layoutMode).toBe("book");
    expect(layout.isHalfFolded).toBe(true);
  });

  test("resolves an unfolded foldable inner canvas to flat split mode", () => {
    const layout = resolveAdaptiveLayout({ status: "fullyOpen", angle: 180 }, { width: 951, height: 669 });
    expect(layout.posture).toBe("flat");
    expect(layout.layoutMode).toBe("split");
    expect(layout.isHalfFolded).toBe(false);
  });
});
