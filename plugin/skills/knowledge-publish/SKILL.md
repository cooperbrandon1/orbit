---
name: knowledge-publish
description: Build the Orbit map from a knowledge repo as an offline HTML file and open it. Publishes it as a Claude artifact only when the person asks for an artifact or a link by name. Use when someone asks to "see the map", "build the map", "publish the map", "update the artifact", or wants something to look at instead of the CLI.
---

# Knowledge publish

**Running Orbit:** `orbit` in the commands below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. In Codex, where that variable is empty, it is `cli/dist/src/cli.js` in the plugin folder, two folders up from this file. Run it that way even if an `orbit` command is installed, so the CLI matches these instructions. Only if that file doesn't exist (a development copy of the plugin) use an installed `orbit`; if there is none either, say the plugin needs reinstalling from the Orbit marketplace.

Builds the map from whatever is in the knowledge repo right now and puts it where the person can see it. The file opens on People, a tile for each kind of person the software serves; each opens into their journeys, and those into the steps, code and data behind them. Apps, Questions and System are along the top. The map is generated, never edited, and never the source of truth. Changes go through an interview, a survey, an import or a pull request, then the map is built again.

**People can answer on it.** Things to decide and guesses at why have buttons. What somebody picks stays in their own browser until they copy it from "answers to send" at the foot of the page. When they paste that block to you, `orbit answer <knowledge-dir> --from <file>` writes it down under their name (the knowledge-interview skill). To ask one person, send them the file with `#questions/<name>` on the end of its address: the page then shows only what is theirs.

## Build

```
orbit validate <knowledge-dir>
orbit viz <knowledge-dir> --out <knowledge-dir>/orbit-map.html
```

If validate reports errors, say so, and build anyway only if the person wants to look at the map as it is.

If the person's automated tests write a results file, add `--results <file>`, once for each file, and pass on anything `orbit viz` says it left out. Results show beside each use case. They never go in the knowledge repo, and a passing test is no reason to call anything on the map confirmed.

`orbit-map.html` is generated, so it belongs in the knowledge repo's `.gitignore` (`orbit init` puts it there; add the line to older repos). Never commit it.

## Show it: offline, by default

Open `orbit-map.html` in the person's browser (`start` on Windows, `open` on a Mac, `xdg-open` on Linux) and say where the file is. It works with no network and leaves the machine only if someone copies it, so this is what "see the map", "build the map", "show me the map" or "rebuild it" get, whether or not the repo has published before.

If `.orbit/artifact.json` exists, add one line saying the artifact still shows the version published on its last publish, and that asking to publish updates it. Don't publish because the file exists.

Treat the file like the knowledge repo: it holds every claim in it. Keep it in the repo folder (it is gitignored there); don't email it, attach it, or put it in a synced folder the repo itself isn't in.

## Publish an artifact: only when asked by name

Publish only when the person's request asks for it in so many words: "publish the map", "make it an artifact", "update the artifact", "give me a link". A request to see, build or open the map is not one. You also need a tool for publishing Claude artifacts; in Claude Code in a terminal there usually isn't one, so say that the Claude app can publish it and stop.

1. Look for `.orbit/artifact.json` in the knowledge repo. It names the artifact this repo publishes to: `{ "artifact": "<slug or link>", "title": "<title>" }`.
2. **First time (no file):** tell the person in one sentence that publishing stores a copy of every claim on claude.ai, private to them until they share it, and ask whether that is fine for this knowledge (an organization's AI policy may say). Publish only on a yes. Create the artifact from `orbit-map.html`, titled "<repo name> · Orbit". Write its slug to `.orbit/artifact.json` and commit that file, so the link stays the same from any machine.
3. **After that:** republish to the same artifact when asked to publish. The request is the go-ahead, so don't ask again.
4. Reply in one line: what changed since last time if you can tell (new nodes, questions answered), and that the link is the same.

Never share the artifact or change who can see it. If the person wants others to see it, they share it from the artifact itself; viewers need access to claude.ai.

## When to suggest it

At the end of an interview, import or reconcile session, offer once to rebuild the map. The rebuild is the offline file; don't offer to publish.

## Never

- Edit the generated file, or treat it as where knowledge lives.
- Publish without a request that asks for an artifact or a link, or from a repo the person hasn't said may go to claude.ai.
- Put real company knowledge in the public Orbit framework repo, including as a sample map.
