export type RsvpStatus = "attending" | "not_attending" | null;

export function getNextAttendeeCount(
  currentCount: number,
  previousStatus: RsvpStatus,
  nextStatus: Exclude<RsvpStatus, null>,
) {
  const previousCounted = previousStatus === "attending";
  const nextCounted = nextStatus === "attending";

  if (!previousCounted && nextCounted) {
    return currentCount + 1;
  }

  if (previousCounted && !nextCounted) {
    return Math.max(0, currentCount - 1);
  }

  return currentCount;
}
