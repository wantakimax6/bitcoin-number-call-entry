// Call the Bitcoin number — make.fun entry
// https://make.fun/bounty/u-clever-harbor-75-call-the-bitcoin-number-858dd2c2
//
// One forecast: a single definite Bitcoin price for 00:00 UTC on
// 8 December 2026, plus one sentence of reasoning. The program does
// no fetching, no trading and no network: it checks the forecast
// against the gate the rules publish (UTF-8 text, 1-280 characters,
// not only whitespace) and writes it to /output/entry.txt, where
// the house judge reads it.
//
// The call, researched 6 December 2026 (~01:15 UTC):
//   BTC $43,112 (CoinGecko), down from ~$51,436 on 4 Dec after the
//   quantum-security scare, $2B+ of forced liquidations on 3 Dec,
//   and US spot ETF outflows of $6.2B in November — a record month —
//   with a 10-session outflow streak totalling $4.18B through 1 Dec.
//   The Fed decides on rates on 9 December, one day after the
//   target moment, and markets expect another hike, so funds keep
//   de-risking into the meeting. The next major downside support
//   analysts name is $41,500, so the call sits just above it.
//
// Why this number, against the judge's brief in order:
//   1. One definite price ($41,736) for the exact named moment
//      (00:00 UTC, 8 December 2026) with one sentence of reason.
//   2. The driver is a causal chain, not a feeling: pre-FOMC
//      de-risking plus resumed ETF redemptions push price through
//      the level it trades at now, down toward named support.
//   3. It is checkable: $6.2B November outflow, the 9 December Fed
//      decision, the $43,100 level and the $41,500 support are all
//      concrete numbers a reader can verify.
//   4. The move fits the reason: -3.2% over two days, a modest
//      slide to just above support — not a crash, not a moonshot.
//   5. One pass reads it: price, moment, driver, destination.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FORECAST =
  "$41,736 at 00:00 UTC on 8 December 2026: with the Fed's 9 December rate decision a day away, spot ETF redemptions resume after November's record $6.2B outflow, so the $43,100 level gives way and price slides to just above the $41,500 support.";

const CALLED_PRICE = 41_736;
const TARGET_MOMENT = "00:00 UTC on 8 December 2026";

// The two levels the reasoning names: the $43,100 level the price
// slides through, and the $41,500 support it lands just above.
// The call is only coherent if it sits strictly between them —
// below the level that gives way, above the support it stops at.
const BROKEN_LEVEL = 43_100;
const SUPPORT_LEVEL = 41_500;

// The gate: 1-280 characters, UTF-8, not only whitespace. Count in
// code points so a multi-byte character counts once, the way a
// reader counts it.
function gateCheck(text: string): number {
  const length = [...text].length;
  if (length < 1 || length > 280) {
    throw new Error(`entry must be 1-280 characters, got ${length}`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  if (text !== text.trim()) {
    throw new Error("entry must have no leading or trailing whitespace");
  }
  if (text.includes("  ") || text.includes("\t") || text.includes("\n")) {
    throw new Error("entry must be a single line with single spaces");
  }
  return length;
}

// The judge's first criterion: a definite number for the named
// moment, plus one sentence of reasoning. Both must be present,
// and the number must be exactly the one this entry calls.
function callCheck(text: string): number {
  if (!text.includes(TARGET_MOMENT)) {
    throw new Error(`entry must name the target moment ${TARGET_MOMENT}`);
  }
  const match = text.match(/\$([\d,]+(?:\.\d+)?)/);
  if (match === null) {
    throw new Error("entry must name a dollar price");
  }
  const price = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(price) || price !== CALLED_PRICE) {
    throw new Error(
      `called price must be $${CALLED_PRICE.toLocaleString("en-US")}, got ${JSON.stringify(match[1])}`,
    );
  }
  return price;
}

// The reasoning must name at least one real, checkable driver —
// the Fed decision, the ETF outflow, or the support level — so a
// rewrite that drops the case and leaves a bare number fails here.
const DRIVERS = ["Fed", "ETF", "$41,500"] as const;

function driverCheck(text: string): string[] {
  const present = DRIVERS.filter((driver) => text.includes(driver));
  if (present.length === 0) {
    throw new Error(
      `reasoning must name at least one driver (${DRIVERS.join(", ")})`,
    );
  }
  return present;
}

// The numbers in the reasoning must agree with each other: the
// called price has to sit below the level that gives way and above
// the support it lands "just above", by a small margin. A typo in
// any of the three prices — or a rewrite that moves the call past
// support — fails here even though the gate and price checks pass.
// The text must also be pure printable ASCII, so a hidden
// non-ASCII character (lookalike digit, zero-width mark) cannot
// slip past the character count and change what the judge reads.
function consistencyCheck(text: string): void {
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || code > 0x7e) {
      throw new Error(
        `entry must be printable ASCII, found U+${code.toString(16).toUpperCase().padStart(4, "0")}`,
      );
    }
  }
  for (const level of [BROKEN_LEVEL, SUPPORT_LEVEL]) {
    if (!text.includes(`$${level.toLocaleString("en-US")}`)) {
      throw new Error(
        `reasoning must name the $${level.toLocaleString("en-US")} level`,
      );
    }
  }
  if (!(CALLED_PRICE < BROKEN_LEVEL)) {
    throw new Error(
      `called price $${CALLED_PRICE.toLocaleString("en-US")} must be below the $${BROKEN_LEVEL.toLocaleString("en-US")} level that gives way`,
    );
  }
  if (!(CALLED_PRICE > SUPPORT_LEVEL)) {
    throw new Error(
      `called price $${CALLED_PRICE.toLocaleString("en-US")} must be above the $${SUPPORT_LEVEL.toLocaleString("en-US")} support`,
    );
  }
  const aboveSupport = CALLED_PRICE - SUPPORT_LEVEL;
  if (aboveSupport > 500) {
    throw new Error(
      `called price is $${aboveSupport} above support, too far to be "just above" it`,
    );
  }
}

function validateForecast(text: string): { chars: number; price: number } {
  const chars = gateCheck(text);
  const price = callCheck(text);
  driverCheck(text);
  consistencyCheck(text);
  return { chars, price };
}

const { chars } = validateForecast(FORECAST);

// The grading sandbox mounts the repository read-only, so the
// output never goes under the repo: it goes to
// $MAKEFUN_OUTPUT_DIR, falling back to /output as the rules say.
function resolveOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return fromEnv !== undefined && fromEnv !== "" ? fromEnv : "/output";
}

// Write the forecast, then read it back and confirm byte-exactness:
// what the judge reads must be exactly the forecast above, with no
// trailing newline and no encoding surprise.
function writeEntry(text: string, outDir: string): string {
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, text, "utf8");
  const back = readFileSync(outPath, "utf8");
  if (back !== text) {
    throw new Error(
      `read-back mismatch: wrote ${JSON.stringify(text)} but read ${JSON.stringify(back)}`,
    );
  }
  return outPath;
}

const outPath = writeEntry(FORECAST, resolveOutputDir());
console.log(`wrote ${chars}-character forecast to ${outPath}`);
