// Product search that forgives plurals, one slipped letter and everyday Roman Urdu. Pure, no imports.

/** What shoppers type, and the words product names use for it. */
const ALSO: Record<string, string[]> = {
  anguthi: ["ring"], baal: ["hair"], bal: ["hair"], balti: ["bucket"], bartan: ["dish", "utensil"],
  chai: ["tea"], chaku: ["knife"], churi: ["bangle", "bracelet"], dabba: ["box", "container"], dant: ["tooth"],
  haar: ["necklace"], jewellery: ["jewelry"], jharoo: ["broom", "brush"], jharu: ["broom", "brush"], jhumka: ["earring"],
  kanghi: ["comb"], kapra: ["cloth"], kapray: ["cloth"], makeup: ["cosmetic"], mobile: ["phone"],
  nakhun: ["nail"], paani: ["water"], pani: ["water"], pocha: ["mop"], sabun: ["soap"],
  safai: ["clean"], toliya: ["towel"], tauliya: ["towel"],
};

const words = (text: string) => text.toLowerCase().split(/[^a-z0-9\u0600-\u06ff]+/).filter(Boolean);

/** The word without its plural ending, near enough for matching the start of another word. */
function stem(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3);
  if (word.length > 4 && /(s|x|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
}

/** One letter added, missing, changed or swapped with its neighbour. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (b.length > a.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

type Searchable = { name: string; code: string; category: string };

function matches(item: Searchable, wanted: string[], forgiving: boolean): boolean {
  const have = words(`${item.name} ${item.category}`);
  return wanted.every((word) => {
    const forms = [stem(word), ...(ALSO[word] ?? ALSO[stem(word)] ?? [])];
    if (forms.some((form) => have.some((other) => other.startsWith(form)))) return true;
    // A slipped letter, only in longer words and only when the first letter is right.
    return forgiving && word.length >= 4 && have.some((other) => other[0] === word[0] && near(stem(word), stem(other)));
  });
}

/** The products a search finds, in the order given. Slipped letters are only forgiven when nothing matches as typed. */
export function searchProducts<T extends Searchable>(items: T[], query: string): T[] {
  const whole = query.trim().toLowerCase();
  if (!whole) return items;
  const wanted = words(whole);
  const plain = (item: T) => item.name.toLowerCase().includes(whole) || item.code.toLowerCase().includes(whole);
  const strict = items.filter((item) => plain(item) || (wanted.length > 0 && matches(item, wanted, false)));
  if (strict.length > 0 || wanted.length === 0) return strict;
  return items.filter((item) => matches(item, wanted, true));
}
