import { addDays, addMinutes, format, parse } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import type { AvailabilityRule } from "@/lib/database.types";

export type OpenSlot = {
  startIso: string;
  endIso: string;
  label: string;
  remaining: number;
};

function parseTimeOnDate(
  dateYmd: string,
  timeHms: string,
  timeZone: string,
): Date {
  const local = parse(
    `${dateYmd} ${timeHms.slice(0, 8)}`,
    "yyyy-MM-dd HH:mm:ss",
    new Date(),
  );
  return fromZonedTime(local, timeZone);
}

export function buildOpenSlots(params: {
  rules: AvailabilityRule[];
  occupancy: Map<string, number>;
  timeZone: string;
  daysAhead?: number;
  now?: Date;
}): OpenSlot[] {
  const { rules, occupancy, timeZone, daysAhead = 14, now = new Date() } =
    params;
  const slots: OpenSlot[] = [];
  const zonedNow = toZonedTime(now, timeZone);

  for (let d = 0; d < daysAhead; d += 1) {
    const day = addDays(zonedNow, d);
    const weekday = day.getDay();
    const dateYmd = format(day, "yyyy-MM-dd");
    const dayRules = rules.filter((r) => r.weekday === weekday);

    for (const rule of dayRules) {
      let cursor = parseTimeOnDate(dateYmd, rule.start_time, timeZone);
      const dayEnd = parseTimeOnDate(dateYmd, rule.end_time, timeZone);

      while (addMinutes(cursor, rule.slot_minutes) <= dayEnd) {
        const end = addMinutes(cursor, rule.slot_minutes);
        if (cursor > now) {
          const startIso = cursor.toISOString();
          const booked = occupancy.get(startIso) ?? 0;
          const remaining = rule.capacity - booked;
          if (remaining > 0) {
            const localStart = toZonedTime(cursor, timeZone);
            slots.push({
              startIso,
              endIso: end.toISOString(),
              label: format(localStart, "HH:mm"),
              remaining,
            });
          }
        }
        cursor = end;
      }
    }
  }

  return slots;
}

export function groupSlotsByDate(
  slots: OpenSlot[],
  timeZone: string,
): { date: string; slots: OpenSlot[] }[] {
  const map = new Map<string, OpenSlot[]>();
  for (const slot of slots) {
    const key = format(toZonedTime(new Date(slot.startIso), timeZone), "yyyy-MM-dd");
    const list = map.get(key) ?? [];
    list.push(slot);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([date, daySlots]) => ({
    date,
    slots: daySlots,
  }));
}
