import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

const source = await readFile(new URL("./app.js", import.meta.url), "utf8");

assert.match(
  source,
  /!detailMap\.getLayer\("unclustered"\)\)\s*return \[\];/,
  "visible-pin refresh must wait until the unclustered layer exists"
);
assert.match(
  source,
  /detailMap\.on\("error",[\s\S]*?controls\.enabled\s*=\s*true;/,
  "a failed detail renderer must return control to the globe"
);
