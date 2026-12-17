// Safe writes, copied from ChordMusic (src/safe-write.js, 4.31) for Draft Desk 0.18.0: a file
// is written to a temporary file beside it and then swapped in, so a crash or a full disk
// half-way through never leaves a backup cut short. Windows can briefly lock a file (OneDrive,
// antivirus): the swap is retried a few times before giving up.
"use strict";
const fs = require("fs");
const path = require("path");

const BUSY = new Set(["EPERM", "EBUSY", "EACCES"]);

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/** Run fn, retrying a few times while Windows says the file or folder is busy */
function retryBusy(fn, { tries = 6, wait = 120 } = {}) {
  let lastError = null;
  for (let i = 0; i < tries; i += 1) {
    try {
      return fn();
    } catch (error) {
      lastError = error;
      if (!BUSY.has(error.code)) throw error;
      sleepSync(wait * (i + 1));
    }
  }
  throw lastError;
}

/** Write a whole file safely (string or bytes); returns the path */
function writeFileSafe(file, data, encoding = "utf8") {
  const dir = path.dirname(file);
  const temp = path.join(dir, `.${path.basename(file)}.${process.pid}.${Date.now()}.tmp`);
  const bytes = typeof data === "string" ? data : Buffer.from(data);
  fs.writeFileSync(temp, bytes, { encoding: typeof data === "string" ? encoding : undefined, flag: "wx" });
  try {
    retryBusy(() => fs.renameSync(temp, file));
  } catch (error) {
    // Keep the original; tidy the temporary copy away.
    try { fs.rmSync(temp, { force: true }); } catch (e) { /* nothing */ }
    throw error;
  }
  return file;
}

/** A friendlier message for the errors people actually meet */
function explain(error, what = "the file") {
  const code = error && error.code;
  if (code === "ENOENT") return `${what} isn't where it was: its folder may have been moved, renamed or deleted.`;
  if (BUSY.has(code)) return `${what} is in use by another program (OneDrive, Explorer or antivirus). Try again in a moment.`;
  if (code === "ENOSPC") return "The disk is full.";
  if (code === "EROFS") return `${what} is on a disk that can't be written to.`;
  return String((error && error.message) || error);
}

module.exports = { writeFileSafe, retryBusy, explain };
