// Fastest Nested JSON Flattener to Dotted CSV (Node 22, plain JavaScript).
//
// Reads /input/<id>.in: a JSON array of objects (nesting at most 32 deep,
// at most 4 MiB). Writes /output/<id>.out: one CSV table where nested
// objects flatten into dotted column names ("user.name"), the header is
// every column name in JavaScript's default string order, rows keep input
// order, and every line (header included) ends with one LF.
//
// Cell forms: a string is its text; a number/boolean is JSON.stringify's
// form; an array is its compact JSON.stringify text, never flattened;
// null and missing fields are empty cells; an empty object names no
// column. A field is quoted exactly when it holds a comma, a double
// quote, LF or CR, with inner quotes doubled (RFC 4180 style). An empty
// input array yields one LF; a table with no columns yields an empty
// header line and one empty line per row.
//
// Speed: the native JSON.parse does the decoding; one walk collects
// (column, cell) pairs per row into flat arrays and interns column names
// in a Map (so "__proto__" and dotted keys are ordinary names). Rows are
// emitted sparsely -- entries sorted by final column index, gaps filled
// with a run of commas -- so sparse rows never allocate a dense array.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const rows = JSON.parse(readFileSync(inDir + '/' + name, 'utf8'));

// Column interning: name -> provisional index, in first-seen order.
const colIndex = new Map();
const colNames = [];

// Flat per-row entries: row r owns idxs/cells[rowStart[r] .. rowStart[r+1]).
const idxs = [];
const cells = [];
const rowStart = [0];

function intern(col) {
  let i = colIndex.get(col);
  if (i === undefined) {
    i = colNames.length;
    colIndex.set(col, i);
    colNames.push(col);
  }
  return i;
}

// Walk one object, appending a (column, cell) pair per leaf. `prefix` is
// the dotted path so far ('' at the row root); keys join with '.' as-is,
// so {"a.b":1} and {"a":{"b":2}} name the same column.
function walk(obj, prefix) {
  const keys = Object.keys(obj);
  for (let k = 0; k < keys.length; k++) {
    const key = keys[k];
    const v = obj[key];
    const col = prefix === '' ? key : prefix + '.' + key;
    if (v === null) {
      idxs.push(intern(col));
      cells.push('');
    } else if (typeof v === 'object') {
      if (Array.isArray(v)) {
        idxs.push(intern(col));
        cells.push(JSON.stringify(v));
      } else {
        walk(v, col); // empty object: adds nothing, names no column
      }
    } else if (typeof v === 'string') {
      idxs.push(intern(col));
      cells.push(v);
    } else {
      // number or boolean: String() matches JSON.stringify here
      // (including -0 -> "0" and 1e+21 / 1e-7 exponent forms).
      idxs.push(intern(col));
      cells.push(String(v));
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  walk(rows[r], '');
  rowStart.push(idxs.length);
}

// Header order is JavaScript's default string sort (UTF-16 code units).
const sorted = colNames.slice().sort();
const nCols = sorted.length;
// Provisional index -> final column position.
const finalPos = new Int32Array(nCols);
for (let i = 0; i < nCols; i++) finalPos[colIndex.get(sorted[i])] = i;

// Quote exactly when the field holds a comma, quote, LF or CR.
function esc(s) {
  if (
    s.indexOf(',') === -1 &&
    s.indexOf('"') === -1 &&
    s.indexOf('\n') === -1 &&
    s.indexOf('\r') === -1
  ) {
    return s;
  }
  return '"' + s.replaceAll('"', '""') + '"';
}

const out = [];
{
  const head = new Array(nCols);
  for (let i = 0; i < nCols; i++) head[i] = esc(sorted[i]);
  out.push(head.join(','));
}

// Emit each row sparsely: sort its entries by final position, then walk
// them filling the gaps (missing/null columns) with comma runs. A row
// with no entries in an nCols-wide table is nCols-1 commas; with no
// columns at all it is the empty line.
const order = [];
for (let r = 0; r < rows.length; r++) {
  const start = rowStart[r];
  const end = rowStart[r + 1];
  const n = end - start;
  order.length = n;
  for (let i = 0; i < n; i++) order[i] = start + i;
  if (n > 1) order.sort((a, b) => finalPos[idxs[a]] - finalPos[idxs[b]]);
  const parts = [];
  let pos = 0; // next column position not yet emitted
  for (let i = 0; i < n; i++) {
    const e = order[i];
    const p = finalPos[idxs[e]];
    if (i === 0) {
      if (p > 0) parts.push(','.repeat(p));
    } else {
      parts.push(','.repeat(p - pos + 1));
    }
    parts.push(esc(cells[e]));
    pos = p + 1;
  }
  if (pos < nCols) parts.push(','.repeat(nCols - pos - (n === 0 ? 1 : 0)));
  out.push(parts.join(''));
}

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.join('\n') + '\n');
