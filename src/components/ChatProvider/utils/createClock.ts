export function createClock(zone: string, locale = 'en-GB') {
  const timeZone = zone === 'default' ? undefined : zone;
  const formatter = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone, ...options });
  const hm = { hour: '2-digit', minute: '2-digit', hour12: false } as const;
  const ymd = { day: 'numeric', month: 'short', year: 'numeric' } as const;
  const time = formatter(hm);
  const date = formatter(ymd);
  const tooltip = formatter({
    ...ymd,
    ...hm,
    second: '2-digit',
    timeZoneName: 'short',
  });
  // Calendar arithmetic must remain Gregorian even for localized digits and calendars.
  const calendar = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  // Use calendar dates in the configured zone. Subtracting a day from the
  // timestamp itself fails around daylight saving transitions.
  function day(value: number) {
    if (!Number.isFinite(value)) return NaN;

    const parts = calendar.formatToParts(value);
    const part = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value);

    return Date.UTC(part('year'), part('month') - 1, part('day')) / 86400000;
  }

  // Share the parsed timestamp across the day, visible time and tooltip. The
  // eviction bound also applies to the default clock in long-lived sessions.
  const recent = new Map<
    string,
    { value: number; time?: string; date?: string; tooltip?: string }
  >();
  const formats = { time, date, tooltip };

  function format(key: keyof typeof formats, iso: string) {
    const saved = recent.get(iso);

    if (saved) return (saved[key] ??= formats[key].format(saved.value));

    const value = Date.parse(iso);

    if (!Number.isFinite(value)) return iso;

    const result = formats[key].format(value);

    if (recent.size >= 4096) recent.delete(recent.keys().next().value!);

    recent.set(iso, { value, [key]: result });

    return result;
  }

  return {
    zone,
    locale,
    time: (iso: string) => format('time', iso),
    date: (iso: string) => format('date', iso),
    tooltip: (iso: string) => format('tooltip', iso),
    day: (iso: string) => day(Date.parse(iso)),
    today: () => day(Date.now()),
  };
}
