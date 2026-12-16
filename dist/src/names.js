import { fieldList } from "./graph.js";
const plain = (s) => s.trim().toLowerCase().replace(/^the\s+/, "").replace(/\s+/g, " ");
/**
 * The nodes a person could mean: the one with that id, else every one whose title or another name
 * (`also_called`) is exactly that, so "back office PC" finds the Office server. Pure.
 */
export function named(g, text) {
    const exact = g.byId.get(text.trim());
    if (exact)
        return [exact];
    const want = plain(text);
    return want ? g.nodes.filter((n) => [n.title, ...fieldList(n, "also_called")].some((s) => plain(s) === want)) : [];
}
