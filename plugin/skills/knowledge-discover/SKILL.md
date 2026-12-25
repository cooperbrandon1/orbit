---
name: knowledge-discover
description: Get an old system's code, logs and database structure off its servers and into one folder, once, so its apps can be read onto the Orbit knowledge map, without getting in the way of the people using them. Use when the code isn't on anybody's machine, when someone says "pull the code off the server", "get the logs", "get the database structure" or "what is even on this box", or when knowledge-survey can't find what it needs and the person doesn't have it. Not needed when the code is already cloned and the structure is already in a file.
---

# Knowledge discovery

**Running Orbit:** `orbit` below means the CLI this plugin ships: `node "${CLAUDE_PLUGIN_ROOT}/cli/dist/src/cli.js"`. In Codex, where that variable is empty, it is `cli/dist/src/cli.js` in the plugin folder, two folders up from this file.

Reading an app needs its code. It goes better with what its database is made of and a count of which pages people open. On an old system all of that sits on a server, and often nowhere else. Get it once, put it in one folder, and nobody has to go back.

## See what is already there

1. **Look first:** `.orbit/local.yaml` in the knowledge repo, the folders beside it, and the folder Claude Code was started in.
2. **Ask once:** "Where are the code, the logs and the database's structure? If you don't have some of it, say which, and we'll get it." Take what they have in whatever form it is in, and collect only what is missing.
3. **Is the code in source control?** Clone it from there. The server's copy still says what is really running, so when they can get both, keep both: the server's as the first commit, and what is in source control as a branch from it.

If everything is there, write down where (last section) and go on to knowledge-survey.

## Before you touch a server

- **Who runs it?** They should know this is happening, even when the person you're talking to has the access.
- **May the code, the counts and the structure go through an AI tool?** The organization's policy says. If the person doesn't know, find out before anything is copied.
- **The person runs the script**, on the server or from a machine that can reach it. Run it yourself only where you have a shell there and they have said yes to that server.
- **Never ask for a password in the conversation.** The script uses their own sign-in, or asks for a database login in a window of its own.
- **A test server first,** when there is one. See how long it takes there, then run it on the real one outside busy hours.

## It must not get in anybody's way

People are working on that server while it is being read. Whatever reads it:

- asks for a little at a time, and after each piece rests for longer than the piece took
- gives every query a few seconds, and gives up on a lock instead of waiting for it
- leaves a database alone after three busy answers in a row, and says so
- uses one connection and one processor, at low priority
- stops after a set time, and carries on from there on the next run
- reads what a database is made of and never a row in it, and leaves today's log alone, since the server is still writing it
- changes nothing, and writes only to a new folder

## Which kind of server

| It runs | Follow |
|---|---|
| Windows with IIS (.NET or classic ASP) and SQL Server | `iis-sql-server.md`, beside this file |
| Anything else | "Another kind of server", below |

Every kind leaves the same folder, so reading the apps afterwards is the same job whatever they ran on:

```
collected.json            when, how much, whether it finished, and anything it couldn't read
sites.csv                 each address, and the folder it points to
code/<folder>/            the code, with passwords and keys replaced by ***
left-out.csv              every file it didn't copy, and why
logs/<site>/pages.csv     page, button when the address says one, sessions, requests, failures
logs/<site>/moves.csv     which page people went to after which
tasks.csv, services.csv   what runs on its own
databases/<name>/         columns.csv, keys.csv, triggers.csv, synonyms.csv, jobs.csv, calls.csv (what calls what,
                          as the server has it), and code/ with each procedure, function, view and trigger
```

Have the person copy the folder off the server, then delete it there. It is as sensitive as the code.

## Another kind of server

Write a script for that machine that leaves the same files. Show it to the person before they run it. It keeps to everything under "It must not get in anybody's way", and:

- takes the values of passwords, keys and logins out of what it copies, before the copy leaves the machine
- counts the logs where they are, so no user name, address or query string leaves
- says what it left out and what it couldn't read

**Find out how that kind of database works before you write anything for it.** Two questions decide what to collect:

- **What does it do on its own when something is saved?** In SQL Server a trigger fires by itself, so it has to come from the database. In Cosmos DB the app names a trigger on each write that should run it, and what follows a write is mostly other code reading the change feed, so both are found in the code.
- **Where is the shape of the data written down?** SQL Server lists its tables and columns. Cosmos DB has no such list: collect the containers, their partition keys and their stored procedures, and take what a document holds from the classes the app reads it into. A careless script there doesn't lock anything. It uses up the throughput the apps are paying for, so set it a low limit.

When it works, offer to send it to the Orbit repo as a file beside `iis-sql-server.md`, with nothing in it from the person's own systems.

## Look at what came back

1. **`collected.json`:** go through the notes. Something it couldn't read is something the map won't know. When `finished` is false, run it again to carry on.
2. **`left-out.csv`:** look for code among it, such as a folder called `backup` that a site really runs from.
3. **Secrets it didn't recognize.** It takes out the shapes it knows. Search the copies for names like `password`, `pwd` and `key`, print the file and line number only, and have the person clear what is left. Any password that was in the code should be changed, since everyone who could read the code could read it. Tell them that, once.
4. **Compiled apps.** A .NET site often has only DLLs and pages on the server. Its source is somewhere else: ask who built it.
5. **The databases.** `orbit procs --schema <name>=<collected>/databases/<name>` says how much code is in one, what runs on its own when a row is saved, and the lines that put SQL together while they run, which nothing can follow.
6. **Folders nobody recognizes** are worth a question. So is a scheduled task that runs something outside every site.

## Put it where it can be read

1. **Code in git:** a repo for each folder in `code/` and each one in `databases/`, one commit as it came off the server. Without a commit nothing can say later what changed. Procedures and triggers are code, often most of it, so they get a repo like any other (`TradeDesk-db`).
2. **`.orbit/local.yaml`** in the knowledge repo says where everything is on this machine. Add it to `.gitignore` if it isn't there.
   ```yaml
   repos: { TradeDesk: C:/src/TradeDesk, Includes: C:/src/Includes, TradeDesk-db: C:/src/TradeDesk-db }
   schemas: { trade-desk-db: C:/src/TradeDesk-db }
   logs: { trade-desk: C:/collected/office/logs/Trade desk }
   ```
3. **`web_addresses`** in `orbit.config.yaml`, from `sites.csv`: which repo each address points to (`/includes: Includes`). The include reader needs that, and the server just said.
4. **Offer to put the server on the map:** the server under the name they gave it, the apps on it and the databases, as proposed, with them as the author. No addresses and no versions.

Keep the collected folder out of the knowledge repo and out of any synced folder. It is as sensitive as the code.

Then go on to knowledge-survey, with the app the counts say people use most.

## Never

- Ask for a password, or write one down.
- Read rows from a table, or put raw log lines into the conversation.
- Change, stop or delete anything on a server.
- Put a real server's files in the public Orbit framework repo.
