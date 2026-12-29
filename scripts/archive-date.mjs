// ZIP stores local calendar fields without a timezone. Reuse the UTC
// calendar of the journal so rebuilding a revision does not change its bytes.
export function archiveDate(events) {
  const date = new Date(events.at(-1).utc);
  return new Date(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds(),
  );
}
