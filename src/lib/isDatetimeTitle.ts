/**
 * True if title is missing or looks like a datetime (e.g. "3/6/2026, 10:53:42 PM").
 * Use to decide when to trigger title backfill.
 */
export function shouldBackfillTitle(title: string | undefined): boolean {
  const t = title?.trim();
  if (!t) return true;
  return (
    /^\d{1,4}[\/\-]\d{1,2}[\/\-]\d{2,4}([,\s]+\d{1,2}:\d{2}(:\d{2})?(\s*[AP]M)?)?$/i.test(t) ||
    /^\d{2,4}[\/\-]\d{1,2}[\/\-]\d{1,2}[T\s]\d{1,2}:\d{2}/.test(t)
  );
}
