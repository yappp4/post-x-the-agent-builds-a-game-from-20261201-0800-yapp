// post-x-the-agent-builds-a-game-from-20261201-0800 — entrypoint (Node 22, standard library only).
//
// The entry is the X post itself: a short video of an AI agent building a tiny
// browser game from one prompt while you watch, posted natively on X from a
// public account, its text carrying make.fun / @makefunai and the account's play
// code, ending with make.fun's referral end card and the referral code. The
// house reads the post's views, likes, reposts, quotes and replies through
// FxTwitter and places go by views + 10x the interactions.
//
// All this program does is carry POST.json from the repository into the harness
// output directory, so the run records exactly which post was graded. It reads
// POST.json, checks it names one real X status address, and writes the same
// address back out with a trailing newline. It exits 0 and prints one line on
// success; a malformed list fails loudly instead of silently shipping a broken
// one. No network, no wall clock, no files outside the repository, and no
// randomness — the two runs write byte-identical output.
//
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Resolve paths from this file's own location, never from process.cwd():
// the grader runs with cwd / and the repository at /bot, so a cwd-based path
// would point at the wrong place. import.meta.url always names the real
// repository root, and MAKEFUN_BOT_DIR overrides it when set.
const REPO_ROOT = process.env.MAKEFUN_BOT_DIR
  ? process.env.MAKEFUN_BOT_DIR
  : dirname(fileURLToPath(import.meta.url));

const POSTS_FILE = join(REPO_ROOT, "POST.json");
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const OUTPUT_PATH = join(OUTPUT_DIR, "POST.json");

// An X status address as X shows it: https://x.com/<handle>/status/<id>,
// the same on twitter.com, www. or mobile. before either, or
// /i/web/status/<id>; a query or fragment after it is read past.
const STATUS_URL =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/\d+|[^/?#]+\/status\/\d+)(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`agent-builds-a-game: ${message}`);
  process.exit(1);
}

function readPostUrl(): string {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(POSTS_FILE, "utf8"));
  } catch (error) {
    fail(`cannot read POST.json at ${POSTS_FILE}: ${(error as Error).message}`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    fail('POST.json must be an object of the form {"url": "..."}');
  }
  const url = (parsed as { url?: unknown }).url;
  if (typeof url !== "string" || !STATUS_URL.test(url)) {
    fail(`POST.json must name one X status address, got: ${String(url)}`);
  }
  return url;
}

function main(): void {
  const url = readPostUrl();

  // Make sure the harness output directory exists, then place the post
  // address there, so both grading runs produce the identical file and the
  // result is fully deterministic.
  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(OUTPUT_PATH, `${JSON.stringify({ url }, null, 2)}\n`, "utf8");

  // The harness collects outputs as another user, so the file must be
  // readable by everyone. Only the written file is chmodded — never the
  // output directory itself (on the grader /output is a root-owned mount
  // point, and chmodding it fails with EPERM).
  chmodSync(OUTPUT_PATH, 0o644);

  console.log(`agent-builds-a-game: wrote ${OUTPUT_PATH} (${url})`);
}

main();
