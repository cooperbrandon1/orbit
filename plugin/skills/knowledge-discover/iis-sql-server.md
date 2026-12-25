# Windows, IIS and SQL Server

`${CLAUDE_PLUGIN_ROOT}/skills/knowledge-discover/collect.ps1` does all of it, in one run for each server, and only reads. Have the person copy it to the server and see what it would do first:

```powershell
.\collect.ps1 -Out C:\temp\orbit -Name office-server -Plan
```

That lists every site with the folder behind it, how much there is in logs, and the databases, and writes nothing. Leave out sites that aren't part of this with `-Site 'Trade desk','Price book'`. Then:

```powershell
.\collect.ps1 -Out C:\temp\orbit -Name office-server -Database 'SQLBOX/TradeDesk','SQLBOX/BackOffice'
```

If it stops early, because its time was up or a database was busy, it says so. The same line with `-Continue` on the end does the rest and reads nothing twice.

- **Run it as an administrator,** since IIS keeps its settings to itself otherwise. For the databases, a sign-in with `VIEW DEFINITION` sees the text of the procedures (`-AskLogin` asks for one in a window when their own can't). The server's list of what calls what is usually only for owners; without it that comes from the text alone, which is most of it.
- **Which databases?** The connections in the copied code name them (`Initial Catalog=`). If nobody knows, run it without `-Database`, look, and run it again with them and `-Continue`.
- **`-Days`** is how far back the logs go, 30 when left out. Ask what a normal month is: a month-end or a yearly job won't show in a quiet one.
- **The server won't run it.** Its admin decides which scripts run there. Ask them, and don't work around it.

## How it stays out of the way

| Setting | When left out | What it does |
|---|---|---|
| `-Pace` | 25 | The most of the time it spends working, in percent. At 25 it rests three seconds for each one it works, and a slow server gets longer rests. |
| `-Patience` | 5 | Seconds a query may take, or wait for a lock, before it is dropped. A batch that is dropped is asked for again in halves after ten seconds. Three in a row and it leaves that database alone. |
| `-Minutes` | 60 | It starts nothing new after this. Logs are counted newest first, so what it has by then is still right, for fewer days. |

It asks SQL Server only for its own lists (`sys.tables`, `sys.sql_modules` and the like), 100 tables or 25 procedures at a time, on one connection and one processor. It reads without holding locks, and SQL Server ends its query first if it ever gets in a deadlock with somebody's. It doesn't open folders that never hold code (`uploads`, `backup`, `node_modules` and so on), unless an address of the site points there, and it leaves today's logs alone. On a busy server, turn `-Pace` down before anything else.

## What it can't see

- **SQL put together while it runs.** `orbit procs` lists each place with its line, for somebody to read.
- **Procedures in another database** the ones here call. Collect that database as well.
- **Encrypted procedures.** Ask who wrote them.
- **Compiled code.** A .NET site often has only DLLs and pages on the server.
