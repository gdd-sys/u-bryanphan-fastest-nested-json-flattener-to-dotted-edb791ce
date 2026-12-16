# Fastest Nested JSON Flattener to Dotted CSV

[![u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![Rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/gdd-sys/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![Reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/gdd-sys/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Bounty: https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce

Entry: `main.ts` (Node 22, plain JavaScript, standard library only) reads
`/input/<id>.in` — a JSON array of objects — and writes `/output/<id>.out`,
one CSV table: nested objects flatten into dotted column names
(`user.name`), the header lists every column in JavaScript's default
string order, rows keep input order, arrays stay compact JSON text,
null/missing fields are empty cells, fields are quoted only when they
hold a comma, quote, LF or CR (inner quotes doubled), and every line
ends with one LF. An empty array yields one LF; a table with no columns
yields an empty header line and one empty line per row.

Run: `node main.ts`
