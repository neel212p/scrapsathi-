/**
 * Prevents spreadsheet formula injection (CSV/Google Sheets CWE-1236)
 * by prefixing values starting with =, +, -, @, \t, or \r with a single quote.
 */
export function sanitizeForSheet(value: string): string {
  const trimmed = value.trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

