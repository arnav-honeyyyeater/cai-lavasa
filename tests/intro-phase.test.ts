import { describe, expect, it } from "vitest";
import { getIntroPhase, resetIntroPhase, setIntroPhase } from "@/lib/intro-phase";

describe("Intro phase external store", () => {
  it("advances monotonically sky -> ui -> handoff -> done and ignores backward transitions", () => {
    resetIntroPhase();
    expect(getIntroPhase()).toBe("sky");

    setIntroPhase("ui");
    expect(getIntroPhase()).toBe("ui");

    setIntroPhase("sky");
    expect(getIntroPhase()).toBe("ui");

    setIntroPhase("handoff");
    expect(getIntroPhase()).toBe("handoff");

    setIntroPhase("done");
    expect(getIntroPhase()).toBe("done");

    setIntroPhase("ui");
    expect(getIntroPhase()).toBe("done");
  });

  it("resets cleanly back to sky for replay triggers", () => {
    setIntroPhase("done");
    expect(getIntroPhase()).toBe("done");

    resetIntroPhase();
    expect(getIntroPhase()).toBe("sky");
  });
});
