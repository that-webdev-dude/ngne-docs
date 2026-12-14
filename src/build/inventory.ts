// Reads the public export inventory of the engine's implementation contract index
// (docs/contracts/NGNE.md): one group per heading, listing its public symbols and types.
export interface InventoryGroup {
  heading: string;
  /** GitHub-style anchor of the heading. */
  anchor: string;
  symbols: string[];
  /** Contract files the group's section links to, in order of first use. */
  contracts: string[];
}

export interface Contract {
  file: string;
  title: string;
}

const LIST_START = /^Public (symbols|types):/;

export function slugify(heading: string): string {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

export function parseInventory(markdown: string): InventoryGroup[] {
  const groups: InventoryGroup[] = [];
  let current: InventoryGroup | undefined;
  let listing = false;
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const heading = /^###\s+(.+)$/.exec(line);
    if (heading) {
      current = { heading: heading[1].trim(), anchor: slugify(heading[1]), symbols: [], contracts: [] };
      groups.push(current);
      listing = false;
      continue;
    }
    if (/^#{1,2}\s/.test(line)) {
      current = undefined;
      listing = false;
      continue;
    }
    if (!current) continue;
    for (const link of line.matchAll(/\]\(([\w-]+\.md)(?:#[^)]*)?\)/g)) {
      if (!current.contracts.includes(link[1])) current.contracts.push(link[1]);
    }
    if (line.trim() === "") {
      listing = false;
      continue;
    }
    if (LIST_START.test(line)) listing = true;
    if (listing) {
      for (const match of line.matchAll(/`([A-Za-z_$][\w$]*)`/g)) current.symbols.push(match[1]);
    }
  }
  return groups.filter((group) => group.symbols.length > 0);
}

/** Reads the contract map table: one row per contract file, with its title. */
export function parseContracts(markdown: string): Contract[] {
  const contracts: Contract[] = [];
  for (const match of markdown.matchAll(/^\|\s*\[([^\]]+)\]\(([\w-]+\.md)\)\s*\|/gm)) {
    contracts.push({ title: match[1], file: match[2] });
  }
  return contracts;
}

/**
 * The contract that owns a group: the only contract its section links to. A group that links
 * to several contracts, or none, has no single owner.
 */
export function owningContract(group: InventoryGroup, contracts: readonly Contract[]): Contract | undefined {
  if (group.contracts.length !== 1) return undefined;
  return contracts.find((contract) => contract.file === group.contracts[0]);
}

export function groupOf(groups: readonly InventoryGroup[], symbol: string): InventoryGroup[] {
  return groups.filter((group) => group.symbols.includes(symbol));
}

export interface InventoryComparison {
  /** Listed in the inventory but not exported by the package entry point. */
  missingExports: string[];
  /** Exported by the package entry point but listed in no inventory group. */
  unlisted: string[];
  /** Listed and exported, but declared without a TSDoc comment. */
  undocumented: string[];
}

export function compareInventory(
  groups: readonly InventoryGroup[],
  exports: ReadonlyMap<string, { documented: boolean }>,
): InventoryComparison {
  const listed = new Set(groups.flatMap((group) => group.symbols));
  return {
    missingExports: [...listed].filter((name) => !exports.has(name)).sort(),
    unlisted: [...exports.keys()].filter((name) => !listed.has(name)).sort(),
    undocumented: [...listed].filter((name) => exports.get(name)?.documented === false).sort(),
  };
}
