import { isWhy } from "./model.js";
import { decisions, isOpen } from "./decisions.js";
import { sameCode, stepsOf } from "./steps.js";
// What is wrong with a question that has sides to pick from, a guess to agree with, or an answer. Pure.
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CODE_REF = /^code:[^/\s]+\/\S/;
/**
 * Asking somebody to settle a difference that isn't one costs their trust. A routine can look different from another and
 * never be reached: its button is gone, or the page stops the case before it gets there. So the code on every side has
 * to be code some step on the map runs, or the code the question itself is about.
 */
function reachable(g, gap) {
    const d = decisions(g).find((x) => x.gap === gap);
    if (!d || !isOpen(d))
        return [];
    const run = g.ofType("use_case").flatMap((u) => stepsOf(u).flatMap((s) => s.code));
    return d.sides
        .flatMap((s) => s.code)
        .filter((p) => !(p.node && gap.about.includes(p.node.id)) && !run.some((c) => sameCode(c, p.ref)))
        .map((p) => p.ref);
}
export function gapProblems(g, gap) {
    const out = [];
    const err = (message) => out.push({ level: "error", message });
    const warn = (message) => out.push({ level: "warning", message });
    const { options, answer } = gap;
    if (options.length === 1)
        err("One option is nothing to decide. Give both sides, or take `options` off and ask it as a plain question.");
    if (options.length && isWhy(gap))
        err("A question has `options` to pick from or a `guess` at why to agree with, not both.");
    options.forEach((o, i) => {
        const where = `Option ${i + 1}`;
        if (!o.says.trim())
            err(`${where} needs \`says\`: the answer in a few words.`);
        for (const c of o.code)
            if (!CODE_REF.test(c))
                err(`${where}: \`code\` is a list like [code:shop/src/Cart.cs#AddLine].`);
        for (const s of o.said_by)
            if (!s.trim() || (/@/.test(s) && !/@\d{4}-\d{2}-\d{2}$/.test(s)))
                err(`${where}: \`said_by\` is a person, with the day when you know it (rosa@2026-10-14), or a document (doc:…).`);
    });
    const says = options.map((o) => o.says.trim().toLowerCase());
    if (new Set(says).size !== says.length)
        err("Two options say the same thing, so nobody can tell them apart.");
    if (options.length && !options.some((o) => o.code.length))
        err("No option names the `code` that does it. When no code is involved, ask it as a plain question.");
    if (gap.about.some((x) => g.byId.get(x)?.type === "rule") && options.filter((o) => o.rule === undefined).length > 1) {
        err("Only one option can be what the rule says now. Give the others `rule`: what the rule would say if they were picked.");
    }
    for (const c of reachable(g, gap)) {
        err(`No step on the map runs ${c}. Check that people can still get to it, and that nothing stops the case before it does: a button that is hidden or greyed out, a check in the page, a constraint in the database. If they can, read the step that runs it. If they can't, there is nothing to decide.`);
    }
    if (gap.status === "answered" && options.length && !answer?.option)
        err("It is answered, so it needs `answer.option`: which one was picked, counting from 1.");
    if (gap.status === "answered" && isWhy(gap) && !answer?.says)
        err("It is answered, so it needs `answer.says`: the reason.");
    if (answer) {
        if (gap.status !== "answered")
            err("It has an answer, so its `status` is answered.");
        if (!DAY.test(answer.on))
            err("`answer` needs `on`: the day it was answered, like 2026-12-24.");
        if (!answer.by && !answer.code.length)
            err("`answer` needs `by`: who answered. When reading the code answered it, give `code` instead.");
        if (answer.option != null && !options[answer.option - 1])
            err(`\`answer.option\` is ${answer.option}, and there are ${options.length} options.`);
        if (answer.option == null && !answer.says?.trim())
            err("`answer` needs `says`, or `option` when it was one of the options.");
        if (answer.code.length && options.length)
            warn("Reading the code can't settle which side is right. Take `answer` off and leave it for a person.");
    }
    return out;
}
