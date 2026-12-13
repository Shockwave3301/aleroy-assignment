// Money arrives as nano-USD in a decimal string. It never goes through
// `number`: a balance can be larger than Number.MAX_SAFE_INTEGER nano.

const NANO_PER_CENT = 10_000_000n;
const NANO_PER_USD = 100n * NANO_PER_CENT;

// Dollars, optionally with "$" and grouping commas, and at most two decimals.
const USD_INPUT = /^\$?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;

const groupDigits = new Intl.NumberFormat("en-US");

/** "1840250000000" -> "$1,840.25". Rounds half up to the cent. */
export function formatNanoUsd(nano: string): string {
  const value = BigInt(nano);
  if (value < 0n) return `-${formatNanoUsd((-value).toString())}`;

  const cents = (value + NANO_PER_CENT / 2n) / NANO_PER_CENT;
  if (cents === 0n && value > 0n) return "<$0.01";

  const dollars = cents / 100n;
  const rest = (cents % 100n).toString().padStart(2, "0");
  return `$${groupDigits.format(dollars)}.${rest}`;
}

/** "$1,250.50" -> "1250500000000". `null` when the text is not an amount in whole cents. */
export function parseUsdToNano(input: string): string | null {
  const match = USD_INPUT.exec(input.trim());
  if (!match) return null;
  const [, dollars, cents = ""] = match;
  const nano = BigInt(dollars.replaceAll(",", "")) * NANO_PER_USD + BigInt(cents.padEnd(2, "0")) * NANO_PER_CENT;
  return nano.toString();
}

/** Sum of nano-USD strings, as a nano-USD string. */
export function sumNano(amounts: string[]): string {
  return amounts.reduce((total, amount) => total + BigInt(amount), 0n).toString();
}
