import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const update = vi.fn();
vi.mock("@/lib/ledgerStore", () => ({ getLedgerStore: () => ({ update }) }));
vi.mock("@/lib/webhooks", async (original) => ({
  ...(await original<typeof import("@/lib/webhooks")>()),
  dispatchBoardNotification: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/email", async (original) => ({
  ...(await original<typeof import("@/lib/email")>()),
  dispatchEmail: vi.fn().mockResolvedValue(undefined),
}));

import { MEMBERSHIP_TRACKS } from "@/lib/webhooks";
import { POST } from "./route";

let caller = 0;
const join = (membershipType: string) =>
  POST(
    new NextRequest("http://localhost/api/members/join", {
      method: "POST",
      headers: { "x-forwarded-for": `10.0.0.${++caller}` },
      body: JSON.stringify({ name: "Test Student", email: "test.1@osu.edu", membershipType }),
    }),
  );

describe("POST /api/members/join", () => {
  beforeEach(() => update.mockClear());

  it.each([...MEMBERSHIP_TRACKS])("accepts the %s track", async (track) => {
    expect((await join(track)).status).toBe(201);
    expect(update).toHaveBeenCalledOnce();
  });

  it("rejects an unknown track without saving", async () => {
    expect((await join("president")).status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });
});
