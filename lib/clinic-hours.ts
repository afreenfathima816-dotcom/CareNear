import type { Clinic, TimeRange, Weekday } from "@/data/clinics";

export type ClinicStatus = "open" | "closed" | "needs-confirmation";

const weekdays: Record<string, Weekday> = {
  Mon: "monday",
  Tue: "tuesday",
  Wed: "wednesday",
  Thu: "thursday",
  Fri: "friday",
  Sat: "saturday",
  Sun: "sunday",
};

function getLocalClinicTime(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return {
    weekday: weekdays[values.weekday],
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

function isWithinRange(time: number, range: TimeRange) {
  const [openHour, openMinute] = range.opensAt.split(":").map(Number);
  const [closeHour, closeMinute] = range.closesAt.split(":").map(Number);
  const opens = openHour * 60 + openMinute;
  const closes = closeHour * 60 + closeMinute;

  return time >= opens && time < closes;
}

export function getClinicStatus(clinic: Clinic, now = new Date()): ClinicStatus {
  const schedule = clinic.clinicHours;
  if (schedule.verification !== "verified" || !schedule.weekly) {
    return "needs-confirmation";
  }

  const { weekday, minutes } = getLocalClinicTime(now);
  if (!weekday) return "needs-confirmation";

  const todaysHours = schedule.weekly[weekday];
  if (!todaysHours) return "needs-confirmation";
  if (todaysHours.length === 0) return "closed";

  return todaysHours.some((range) => isWithinRange(minutes, range))
    ? "open"
    : "closed";
}
