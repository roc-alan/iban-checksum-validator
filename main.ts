// Fastest Bulk IBAN Checksum Validator in Node.
//
// One candidate IBAN per line in, "<CC> VALID" or "<CC> INVALID"
// per line out ("XX" when the first two characters are not both
// ASCII letters). Spaces are stripped and letters uppercased
// first; validity is length 15..34, /^[A-Z]{2}\d{2}[A-Z0-9]+$/,
// and ISO 13616 mod-97 == 1 on the rearranged string.
//
// The mod-97 runs as a single character scan in rearranged order
// (from index 4, wrapping to the first four): a digit folds in as
// rem*10+d, a letter as rem*100+(10..35), so no big integers and
// no intermediate strings are ever built.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

function verdict(line) {
  // Collect char codes with spaces stripped and a-z uppercased.
  const codes = [];
  for (let i = 0; i < line.length; i++) {
    let c = line.charCodeAt(i);
    if (c === 32) continue;
    if (c >= 97 && c <= 122) c -= 32;
    codes.push(c);
  }
  const isLetter = (c) => c >= 65 && c <= 90;
  const cc =
    codes.length >= 2 && isLetter(codes[0]) && isLetter(codes[1])
      ? String.fromCharCode(codes[0], codes[1])
      : "XX";
  const n = codes.length;
  let valid =
    n >= 15 &&
    n <= 34 &&
    isLetter(codes[0]) &&
    isLetter(codes[1]) &&
    codes[2] >= 48 && codes[2] <= 57 &&
    codes[3] >= 48 && codes[3] <= 57;
  if (valid) {
    let rem = 0;
    for (let k = 0; k < n; k++) {
      const c = codes[k < n - 4 ? k + 4 : k - (n - 4)];
      if (c >= 48 && c <= 57) {
        rem = (rem * 10 + (c - 48)) % 97;
      } else if (isLetter(c)) {
        rem = (rem * 100 + (c - 55)) % 97;
      } else {
        valid = false;
        break;
      }
    }
    valid = valid && rem === 1;
  }
  return cc + (valid ? " VALID" : " INVALID");
}

function solve(text) {
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines.map(verdict).join("\n") + "\n";
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
let names = [];
try {
  names = readdirSync(inDir).filter((name) => name.endsWith(".in"));
} catch {
  names = [];
}
if (names.length) {
  mkdirSync(outDir, { recursive: true });
  for (const name of names.sort()) {
    const text = readFileSync(inDir + "/" + name, "utf8");
    writeFileSync(outDir + "/" + name.slice(0, -3) + ".out", solve(text));
  }
} else {
  process.stdout.write(solve(readFileSync(0, "utf8")));
}
