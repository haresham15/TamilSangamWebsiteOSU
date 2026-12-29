import { describe, expect, it } from "vitest";
import { DRAWER_EXTRA_ROUTES, getActiveRoute, getRouteLabel } from "./navRoutes";

describe("header route label", () => {
  it.each([
    ["/", "Home", "முகப்பு"],
    ["/dance", "Dance", "நடனம்"],
    ["/dance/", "Dance", "நடனம்"],
    ["/join", "Join", "இணையுங்கள்"],
    ["/ideas", "Ideas", "கருத்துகள்"],
    ["/initiatives", "Initiatives", "முன்னெடுப்புகள்"],
    ["/faq", "FAQ", "கேள்வி-பதில்"],
    ["/events/yaar-andha-killer", "Events", "நிகழ்வுகள்"],
  ])("names %s", (path, en, ta) => expect(getRouteLabel(path)).toEqual({ en, ta }));

  it("names pages without a Tamil label", () => {
    expect(getRouteLabel("/privacy")).toEqual({ en: "Privacy" });
    expect(getRouteLabel("/pillars/kalai").en).toBe("Pillars");
  });

  it("never falls back to Home", () => {
    expect(getRouteLabel("/nope").en).toBe("Tamil Sangam");
    expect(getActiveRoute("/nope")).toBeNull();
    expect(getActiveRoute("/dance")).toBeNull();
  });

  it("offers Gallery, Dance and FAQ in the drawer", () => {
    expect(DRAWER_EXTRA_ROUTES.map((r) => r.href)).toEqual(["/events#photo-archives", "/dance", "/faq"]);
  });
});
