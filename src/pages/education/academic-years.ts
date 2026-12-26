// The first year offered before the list followed the calendar.
const FIRST_YEAR = 2023;
/** The academic year starts in September, Jakarta time. */
const START_MONTH = 9;

const yearMonth = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "numeric",
  timeZone: "Asia/Jakarta",
});

const startYear = (now: Date) => {
  const parts = yearMonth.formatToParts(now);
  const read = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return read("month") >= START_MONTH ? read("year") : read("year") - 1;
};

const label = (year: number) => `${year}/${year + 1}`;

export const currentAcademicYear = (now = new Date()) => label(startYear(now));

/** Newest first, including years that existing records already use. */
export const academicYears = (used: string[] = [], now = new Date()) => {
  const years = new Set(used.filter(Boolean));
  for (let year = FIRST_YEAR; year <= startYear(now); year++) {
    years.add(label(year));
  }
  return [...years].sort().reverse();
};
