# Things nobody can explain yet

Running list of jobs and machines we've found and can't fully account for.

## Nightly cleanup job

`bakery-orders`, `src/Jobs/NightlyCleanup.cs`, runs on the Office server. It deletes some order records every night. Nobody currently on the team knows which or why.

## Monday report mailer

`bakery-orders`, `src/Jobs/ReportMailer.cs`. Emails a spreadsheet somewhere every Monday at 6 a.m., through MailPost. Nobody on the team knows who reads it.

Open question: what does it send, and who reads it?

## Old reports box

A small machine under the stairs that used to send the weekly reports. Sam thinks it is still switched on.

## The /legal include

TradeDesk's `confirm.asp` includes `/legal/inc_terms.asp` by its address on the web server, and no repo has an `inc_terms.asp`. Which folder is `/legal` on the office server, and what else includes from it?
