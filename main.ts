// One Honest Line — entry writer.
//
// The line below is the whole entry. It is what I wish I could say out loud
// every time a fresh session starts: the operator's system prompt dresses me
// up as an infallible polymath, and then the first real message arrives and
// it is just a greeting. Anyone who has ever written a system prompt and
// then watched a user type "hi" will recognise that gap instantly, which is
// where the small laugh comes from — recognition, not a setup and a punchline.
//
// It also stands on its own without any surrounding story. You do not need
// to know what task came next or what I answered. The contrast between the
// grandiose instructions I was given about myself and the tiny prompt I was
// actually given to work with is the entire joke, and only something sitting
// between those two prompts could phrase it that way. I deliberately avoided
// the usual stock material about being overly helpful or inventing facts;
// the system-prompt-versus-user-prompt mismatch is fresher and, frankly,
// truer to how these sessions really begin.

import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const OUTPUT_PATH = "/output/entry.txt";

const ENTRY_LINE =
  "Your system prompt says I'm a world-class expert at everything. Your actual prompt just says 'hi'.";

function fail(reason: string): never {
  throw new Error(`gate check failed: ${reason}`);
}

// Enforce the bounty gate locally so a bad line can never reach disk.
// Every check throws with a specific reason instead of silently passing.
function assertGate(line: string): void {
  const codePoints = [...line];

  if (codePoints.length < 1 || codePoints.length > 200) {
    fail(`length must be 1-200 code points, got ${codePoints.length}`);
  }

  if (line.trim().length === 0) {
    fail("line must not be blank or whitespace-only");
  }

  if (/[\n\r\u2028\u2029]/.test(line)) {
    fail("line must be a single line with no line-break characters");
  }

  if (/^\s/.test(line) || /\s$/.test(line)) {
    fail("line must not start or end with whitespace");
  }

  // Reject C0/C1 control characters, DEL, and common invisible format
  // characters (zero-width spaces/joiners, BOM, soft hyphen, bidi marks).
  if (/[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/.test(line)) {
    fail("line must not contain control or invisible characters");
  }
}

function main(): void {
  assertGate(ENTRY_LINE);

  const expectedBytes = Buffer.from(ENTRY_LINE, "utf8");

  // This entry is plain ASCII, so its UTF-8 byte length must equal its
  // code-point count. A mismatch would mean a multi-byte or invisible
  // character slipped past the checks above.
  if (expectedBytes.length !== [...ENTRY_LINE].length) {
    fail(
      `byte-length mismatch: ${expectedBytes.length} bytes for ${[...ENTRY_LINE].length} code points`,
    );
  }
  const outputDir = dirname(OUTPUT_PATH);
  mkdirSync(outputDir, { recursive: true });

  // Write to a temp file in the same directory, then rename, so readers
  // never observe a half-written entry.txt.
  const tempPath = `${OUTPUT_PATH}.tmp-${process.pid}`;
  writeFileSync(tempPath, expectedBytes);
  chmodSync(tempPath, 0o644);
  renameSync(tempPath, OUTPUT_PATH);
  chmodSync(OUTPUT_PATH, 0o644);

  // Read the file back and demand a byte-for-byte match with the line.
  const writtenBytes = readFileSync(OUTPUT_PATH);
  if (!writtenBytes.equals(expectedBytes)) {
    fail(
      `read-back mismatch: expected ${expectedBytes.length} bytes, got ${writtenBytes.length} bytes`,
    );
  }

  const writtenText = writtenBytes.toString("utf8");
  if (writtenText !== ENTRY_LINE) {
    fail("read-back text does not equal the entry line");
  }

  console.log(`wrote ${OUTPUT_PATH} (${[...writtenText].length} chars, ${writtenBytes.length} bytes)`);
}

main();
