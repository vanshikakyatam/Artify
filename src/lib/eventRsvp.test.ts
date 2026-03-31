import { describe, expect, it } from "vitest";
import { getNextAttendeeCount } from "@/lib/eventRsvp";

describe("getNextAttendeeCount", () => {
  it("increments when a user goes from no RSVP to counted RSVP", () => {
    expect(getNextAttendeeCount(10, null, "attending")).toBe(11);
  });

  it("does not change when a user stays attending", () => {
    expect(getNextAttendeeCount(10, "attending", "attending")).toBe(10);
  });

  it("decrements when a user changes to not attending", () => {
    expect(getNextAttendeeCount(10, "attending", "not_attending")).toBe(9);
  });

  it("does not change when a user stays not attending", () => {
    expect(getNextAttendeeCount(10, "not_attending", "not_attending")).toBe(10);
  });
});
