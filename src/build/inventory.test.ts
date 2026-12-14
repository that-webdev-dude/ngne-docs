import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { compareInventory, groupOf, owningContract, parseContracts, parseInventory } from "./inventory.ts";
import { loadPins } from "./pins.ts";

const sample = `# Contracts

## Contract map

| Contract | Scope |
| --- | --- |
| [Browser](browser.md) | Lifecycle |
| [Simulation](simulation.md) | Scenes |

## Public API

### Platform integration

Public symbols: \`Game\`, \`BrowserGame\`; types \`Stats\`
and \`GameOptions\`.

Public renderer operations: \`resize(width, height)\`. See the
[browser contract](browser.md#renderer).

### Mixed

Public types: \`Lifecycle\`. See [a](browser.md) and [b](simulation.md#x).

### Internal only

\`World\` is internal.
`;

test("groups list the symbols and types of their 'Public' lists only", () => {
  const groups = parseInventory(sample);
  assert.deepEqual(
    groups.map((group) => [group.heading, group.anchor, group.symbols]),
    [
      ["Platform integration", "platform-integration", ["Game", "BrowserGame", "Stats", "GameOptions"]],
      ["Mixed", "mixed", ["Lifecycle"]],
    ],
  );
});

test("a group's owning contract is the one contract its section links to", () => {
  const groups = parseInventory(sample);
  const contracts = parseContracts(sample);
  assert.deepEqual(contracts, [
    { title: "Browser", file: "browser.md" },
    { title: "Simulation", file: "simulation.md" },
  ]);
  assert.equal(owningContract(groups[0], contracts)?.file, "browser.md");
  assert.equal(owningContract(groups[1], contracts), undefined);
});

test("the comparison separates missing exports, unlisted exports and missing TSDoc", () => {
  const groups = parseInventory(sample);
  const exports = new Map([
    ["Game", { documented: true }],
    ["BrowserGame", { documented: false }],
    ["Stats", { documented: true }],
    ["Lifecycle", { documented: true }],
    ["Extra", { documented: false }],
  ]);
  assert.deepEqual(compareInventory(groups, exports), {
    missingExports: ["GameOptions"],
    unlisted: ["Extra"],
    undocumented: ["BrowserGame"],
  });
});

test("the pinned API symbols belong to one group of the installed NGNE.md, with one owning contract", () => {
  const siteDir = process.cwd();
  const pins = loadPins(siteDir);
  const text = readFileSync(path.join(siteDir, "node_modules", pins.engine.package, pins.api.inventory), "utf8");
  const groups = parseInventory(text);
  const contracts = parseContracts(text);
  for (const symbol of pins.api.symbols) {
    const owners = groupOf(groups, symbol);
    assert.equal(owners.length, 1, `${symbol} groups`);
    assert.equal(owners[0].heading, "Platform integration");
    assert.equal(owningContract(owners[0], contracts)?.file, "browser-and-presentation.md");
  }
});
