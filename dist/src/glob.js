/** Minimal glob matching for `paths`: `**` spans folders, `*` stays inside one, `?` is one character. */
export function globToRegExp(glob) {
    let re = "";
    const g = glob.replace(/\\/g, "/").replace(/^\.\//, "");
    for (let i = 0; i < g.length; i++) {
        const c = g[i];
        if (c === "*") {
            if (g[i + 1] === "*") {
                const slash = g[i + 2] === "/";
                re += slash ? "(?:.*/)?" : ".*";
                i += slash ? 2 : 1;
            }
            else
                re += "[^/]*";
        }
        else if (c === "?")
            re += "[^/]";
        else
            re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
    return new RegExp(`^${re}$`);
}
export const matchesAny = (path, globs) => {
    const p = path.replace(/\\/g, "/").replace(/^\.\//, "");
    return globs.some((g) => globToRegExp(g).test(p) || globToRegExp(g.replace(/\/\*\*$/, "")).test(p));
};
