#requires -Version 3
<#
.SYNOPSIS
  Collects what Orbit needs from one Windows web server into one folder. Reads only: it changes nothing on the server.

.DESCRIPTION
  The code of each site, a count of the pages people open, what runs on a schedule, and the structure of the databases
  you name. Passwords and keys are taken out of the copies as they are made. The logs become counts here, so no user
  name, address or query string leaves the server. No rows are read from any of your tables.

  People are using this server, so it stays out of their way. It works in small batches and rests after each one, longer
  when the server is slow to answer. A query that takes more than -Patience seconds, or that would wait on somebody
  else's lock, is dropped. After three of those in a row it leaves that database alone. It stops after -Minutes, and the
  same line with -Continue picks up where it stopped.

  Run it on the server, in Windows PowerShell, as somebody who can read the sites' folders and IIS's own
  settings (an administrator, on most servers). Look at -Plan first: it says what would be read, and writes nothing.

.EXAMPLE
  .\collect.ps1 -Out C:\temp\orbit -Name office-server -Plan
.EXAMPLE
  .\collect.ps1 -Out C:\temp\orbit -Name office-server -Database 'SQLBOX/TradeDesk','SQLBOX/BackOffice'
.EXAMPLE
  .\collect.ps1 -Out C:\temp\orbit -Name office-server -Database 'SQLBOX/TradeDesk','SQLBOX/BackOffice' -Continue
#>
param(
  # A new or empty folder to write to.
  [string]$Out,
  # What to call this server. Any name will do.
  [string]$Name = 'server',
  # Only these sites, by the name they have in IIS. Left out, all of them.
  [string[]]$Site,
  # How many days of logs to count.
  [int]$Days = 30,
  # Databases to read the structure of, as server/database.
  [string[]]$Database,
  # Ask for a database user name and password in a window, when your own Windows sign-in can't get in.
  [switch]$AskLogin,
  # Say what would be read, and write nothing.
  [switch]$Plan,
  # The most of the time it may spend working, in percent. At 25 it rests three seconds for each one it works.
  [ValidateRange(5, 100)][int]$Pace = 25,
  # How many seconds a query may take before it is dropped.
  [ValidateRange(1, 60)][int]$Patience = 5,
  # Start nothing new after this many minutes.
  [ValidateRange(1, 1440)][int]$Minutes = 60,
  # Carry on in a folder an earlier run stopped in.
  [switch]$Continue,
  [string]$IisConfig = "$env:windir\System32\inetsrv\config\applicationHost.config",
  # Load the functions and stop. The tests use this.
  [switch]$Library
)

Set-StrictMode -Version 2
$ErrorActionPreference = 'Stop'

# ---------------------------------------------------------------- the part that only works things out: values in, values out

$CodeFiles = '.asp', '.asa', '.inc', '.aspx', '.ascx', '.ashx', '.asmx', '.asax', '.master', '.cshtml', '.vbhtml', '.svc', '.cs', '.vb', '.csproj', '.vbproj', '.sln', '.config', '.sql', '.vbs', '.wsf', '.ps1', '.bat', '.cmd', '.js', '.ts', '.jsx', '.tsx', '.css', '.htm', '.html', '.php', '.rdl'
$CodeNames = '^(appsettings.*|package|tsconfig)\.json$'
$SkipFolders = '.git', '.svn', '.vs', 'node_modules', 'packages', 'bin', 'obj', 'log', 'logs', 'temp', 'tmp', 'upload', 'uploads', 'backup', 'backups', 'app_data', 'aspnet_client'
$MostBytes = 2MB

# Whether a folder is worth opening. An uploads folder can hold a million files, and listing them is work for the server.
function Test-Skip([string]$Folder) { $SkipFolders -contains $Folder.ToLower() }

# Why a file is left behind, or nothing when it is code worth copying.
function Get-SkipReason([string]$File, [long]$Length) {
  $dot = $File.LastIndexOf('.')
  $kind = if ($dot -ge 0) { $File.Substring($dot).ToLower() } else { '' }
  if ($CodeFiles -notcontains $kind -and $File -notmatch $CodeNames) { return 'not code' }
  if ($Length -gt $MostBytes) { return 'over 2 MB' }
  return $null
}

$Words = 'password|passwd|pwd|secret|api_?key|access_?key|token'
# Text with the values of passwords and keys replaced by ***. Which database a connection opens stays: that is worth knowing.
function Hide-Secrets([string]$Text) {
  $lines = $Text -split "`n"
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match '(?i)\b(data source|server|provider|initial catalog|database|driver|dsn)\s*=') {
      $lines[$i] = $lines[$i] -replace '(?i)\b(password|pwd|user\s*id|uid)(\s*=\s*)([^;"''\r]+)', '$1$2***'
    }
  }
  $Text = $lines -join "`n"
  $Text = $Text -replace "(?i)(<add\s[^>]*?\b(?:key|name)\s*=\s*""[^""]*(?:$Words)[^""]*""[^>]*?\bvalue\s*=\s*"")[^""]+", '$1***'
  $Text = $Text -replace '(?i)(<identity\b[^>]*?\buserName\s*=\s*")[^"]+', '$1***'
  # A name like strPassword or "ApiKey" given a value in quotes. One put together from other values holds no secret itself.
  # It starts at the word itself: with "any letters before it" a long line of hex would keep a processor busy for hours.
  $given = "((?:$Words)[\w.-]{0,64}[""']?\s*[:=]\s*)([""'])((?:(?!\2)[^\r\n])+)\2"
  return [regex]::Replace($Text, $given, { param($m) if ($m.Groups[3].Value -match '[&+]|<%|\$\{') { $m.Value } else { $m.Groups[1].Value + $m.Groups[2].Value + '***' + $m.Groups[2].Value } }, 'IgnoreCase', [TimeSpan]::FromSeconds(10))
}

# Every address each site answers at, and the folder behind it, from IIS's own settings file.
function Read-Sites([xml]$Config) {
  $sites = $Config.SelectSingleNode('/configuration/system.applicationHost/sites')
  if (-not $sites) { return }
  $common = $sites.SelectSingleNode('siteDefaults/logFile/@directory')
  $logs = if ($common) { $common.Value } else { '%SystemDrive%\inetpub\logs\LogFiles' }
  foreach ($s in $sites.SelectNodes('site')) {
    $own = $s.SelectSingleNode('logFile/@directory')
    # "*:80:trade.bakery.example": the names people type. The machine's own address stays out.
    $names = @($s.SelectNodes('bindings/binding') | ForEach-Object { ($_.GetAttribute('bindingInformation') -split ':')[-1] } | Where-Object { $_ }) | Select-Object -Unique
    foreach ($app in $s.SelectNodes('application')) {
      foreach ($v in $app.SelectNodes('virtualDirectory')) {
        $address = ($app.GetAttribute('path').TrimEnd('/') + '/' + $v.GetAttribute('path').Trim('/')).TrimEnd('/')
        [pscustomobject]@{
          site = $s.GetAttribute('name'); address = $(if ($address) { $address } else { '/' }); names = ($names -join ' ')
          folder = $v.GetAttribute('physicalPath'); logs = $(if ($own) { $own.Value } else { $logs }) + '/W3SVC' + $s.GetAttribute('id')
        }
      }
    }
  }
}

# Counting a log. Visitors are told apart by address and browser only while a file is counted, and neither is written down.
# Only the visitors of one file are ever held, so a year of logs takes no more memory than a day.
function New-Tally { @{ Pages = @{}; Moves = @{}; Sessions = 0; From = $null; To = $null } }

$Pictures = '\.(?:gif|jpe?g|png|ico|bmp|svg|css|js|map|woff2?|ttf|eot|axd|txt|pdf) '
# "?cmd=pause&order=12" says which button was pressed and which order. Only the button is kept, and only when it is a plain word.
$Buttons = New-Object Text.RegularExpressions.Regex('(?:^|&)(action|act|cmd|command|mode|op|do|task)=([a-z][a-z_-]{0,24})(?=&|$)', 'IgnoreCase, Compiled')

function Add-ToTally($Tally, [IO.TextReader]$Reader, [scriptblock]$Rest = {}) {
  $at = @{}; $n = 0; $visitors = @{}; $pages = $Tally.Pages; $moves = $Tally.Moves; $picture = $null; $today = ''; $midnight = 0
  while ($null -ne ($line = $Reader.ReadLine())) {
    if (++$n % 2000 -eq 0) { & $Rest }
    if ($line.StartsWith('#')) {
      if ($line.StartsWith('#Fields:')) {
        $at = @{}; $i = 0; foreach ($f in $line.Substring(8).Trim() -split '\s+') { $at[$f] = $i++ }
        $iPage, $iQuery, $iMethod, $iDay, $iTime, $iAddress, $iBrowser, $iStatus = foreach ($f in 'cs-uri-stem', 'cs-uri-query', 'cs-method', 'date', 'time', 'c-ip', 'cs(User-Agent)', 'sc-status') { if ($at.ContainsKey($f)) { $at[$f] } else { -1 } }
        # The page is one field among many, and a query or a referrer can end in .pdf too.
        $picture = if ($iPage -ge 0) { New-Object Text.RegularExpressions.Regex("^(?:\S+ ){$iPage}\S*$Pictures", 'IgnoreCase, Compiled') } else { $null }
      }
      continue
    }
    # Most lines are pictures and styles. Pass over them before doing anything else with them.
    if (-not $picture -or $picture.IsMatch($line)) { continue }
    $f = $line.Split(' ')
    if ($f.Count -lt $at.Count) { continue }
    $page = $f[$iPage].ToLower(); $day = $f[$iDay]; $time = $f[$iTime]
    if ($day -ne $today) {
      $today = $day; $midnight = [datetime]::ParseExact($day, 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture).Subtract([datetime]'2000-01-01').TotalMinutes
      if (-not $Tally.From -or $day -lt $Tally.From) { $Tally.From = $day }
      if (-not $Tally.To -or $day -gt $Tally.To) { $Tally.To = $day }
    }
    $when = $midnight + [int]$time.Substring(0, 2) * 60 + [int]$time.Substring(3, 2)
    $who = $f[$iAddress]; if ($iBrowser -ge 0) { $who += ' ' + $f[$iBrowser] }
    $was = $visitors[$who]
    # Half an hour with nothing opened, and what comes next is another visit.
    if (-not $was -or ($when - $was.When) -gt 30) { $Tally.Sessions++; $was = @{ When = $when; Page = ''; Seen = @{} }; $visitors[$who] = $was }
    $was.When = $when
    $button = ''
    if ($iQuery -ge 0 -and $f[$iQuery] -ne '-') { $m = $Buttons.Match($f[$iQuery]); if ($m.Success) { $button = ($m.Groups[1].Value + '=' + $m.Groups[2].Value).ToLower() } }
    $key = $page + "`t" + $f[$iMethod] + "`t" + $button
    $row = $pages[$key]
    if (-not $row) { $row = @{ Requests = 0; Failed = 0; Sessions = 0 }; $pages[$key] = $row }
    $row.Requests++
    if ($iStatus -ge 0 -and [int]$f[$iStatus] -ge 400) { $row.Failed++ }
    if (-not $was.Seen[$key]) { $was.Seen[$key] = $true; $row.Sessions++ }
    if ($was.Page -and $was.Page -ne $page) {
      $move = $was.Page + "`t" + $page
      if (-not $was.Seen[$move]) { $was.Seen[$move] = $true; $moves[$move] = 1 + $moves[$move] }
    }
    $was.Page = $page
  }
}
function Get-PageRows($Tally) {
  $Tally.Pages.GetEnumerator() | ForEach-Object { $k = $_.Key -split "`t"; [pscustomobject]@{ page = $k[0]; method = $k[1]; button = $k[2]; sessions = $_.Value.Sessions; requests = $_.Value.Requests; failed = $_.Value.Failed } } | Sort-Object @{ e = 'sessions'; Descending = $true }, page, method, button
}
function Get-MoveRows($Tally) {
  $Tally.Moves.GetEnumerator() | ForEach-Object { $k = $_.Key -split "`t"; [pscustomobject]@{ from = $k[0]; to = $k[1]; sessions = $_.Value } } | Sort-Object @{ e = 'sessions'; Descending = $true }, from, to
}

# A folder name that is safe anywhere and not taken yet.
function Get-FreeName([string]$Wanted, $Taken) {
  $base = ($Wanted -replace '[^\w. -]', '-').Trim(' .-')
  if (-not $base) { $base = 'site' }
  $free = $base
  for ($n = 2; $Taken -contains $free; $n++) { $free = "$base-$n" }
  return $free
}

# How long to rest after some work, so that no more than $Pace percent of the time goes on working. The longer the work
# took, the busier the server is, and the longer it is left alone.
function Get-RestMs([double]$WorkedMs, [int]$Pace) { [int][Math]::Min(30000, $WorkedMs * (100 - $Pace) / $Pace) }

# Whether a query failed because the server had something better to do: it took too long, or somebody held a lock.
function Test-Busy($Problem) {
  for ($e = $Problem; $e; $e = $e.InnerException) {
    if ($e.PSObject.Properties['Number'] -and (-2, 1205, 1222) -contains $e.Number) { return $true }
    if ($e.Message -match '(?i)timeout expired|lock request time ?out|deadlock') { return $true }
  }
  return $false
}

# Asks about many things a few at a time. When the server is busy it waits and asks about fewer. After three in a row it
# gives up, so it never adds to a queue. -Get is handed some ids; -Rest is handed how many seconds to wait at least.
function Read-InBatches($Ids, [int]$Size, [scriptblock]$Get, [scriptblock]$Rest, $State) {
  $Ids = @($Ids); $todo = New-Object Collections.Queue
  for ($i = 0; $i -lt $Ids.Count; $i += $Size) { $todo.Enqueue(@($Ids[$i..([Math]::Min($i + $Size, $Ids.Count) - 1)])) }
  while ($todo.Count) {
    if (Test-Stop) { throw 'there was no time left' }
    $some = @($todo.Dequeue())
    try { & $Get $some; $State.Busy = 0; & $Rest 0 }
    catch {
      if (-not (Test-Busy $_.Exception)) { throw }
      $State.Busy++
      if ($State.Busy -ge 3) { throw 'it is too busy right now. Run the same line again later with -Continue' }
      if ($some.Count -gt 1) { $half = [int][Math]::Floor($some.Count / 2); $todo.Enqueue(@($some[0..($half - 1)])); $todo.Enqueue(@($some[$half..($some.Count - 1)])) }
      else { [void]$State.Skipped.Add($some[0]) }
      & $Rest 10
    }
  }
}

# Every question asked of a SQL Server. All of them are about its own catalog: names, the text of procedures, and what
# calls what. {0} is a few object ids. No functions like OBJECT_NAME, which can wait on a lock whatever the settings are.
$Questions = @{
  # Never wait on somebody else's lock, never win a deadlock against them, never hold a lock on what is read.
  First    = 'SET LOCK_TIMEOUT {0}; SET DEADLOCK_PRIORITY LOW; SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED; SET NOCOUNT ON'
  Tables   = 'SELECT t.object_id AS id FROM sys.tables t WHERE t.is_ms_shipped = 0'
  Columns  = 'SELECT s.name AS [schema], t.name AS [table], c.name AS [column], y.name AS [type] FROM sys.tables t JOIN sys.schemas s ON s.schema_id = t.schema_id JOIN sys.columns c ON c.object_id = t.object_id JOIN sys.types y ON y.user_type_id = c.user_type_id WHERE t.object_id IN ({0}) ORDER BY s.name, t.name, c.column_id'
  Keys     = 'SELECT t.name AS [table], pc.name AS [column], rt.name AS [to_table], rc.name AS [to_column], fk.delete_referential_action_desc AS [on_delete], fk.update_referential_action_desc AS [on_update] FROM sys.foreign_key_columns k JOIN sys.foreign_keys fk ON fk.object_id = k.constraint_object_id JOIN sys.tables t ON t.object_id = k.parent_object_id JOIN sys.columns pc ON pc.object_id = k.parent_object_id AND pc.column_id = k.parent_column_id JOIN sys.tables rt ON rt.object_id = k.referenced_object_id JOIN sys.columns rc ON rc.object_id = k.referenced_object_id AND rc.column_id = k.referenced_column_id WHERE k.parent_object_id IN ({0})'
  Code     = "SELECT o.object_id AS id, o.type_desc AS [kind], s.name AS [schema], o.name AS [name] FROM sys.objects o JOIN sys.schemas s ON s.schema_id = o.schema_id WHERE o.is_ms_shipped = 0 AND o.type IN ('P', 'V', 'FN', 'IF', 'TF', 'TR')"
  Text     = 'SELECT m.object_id AS id, m.definition AS [text] FROM sys.sql_modules m WHERE m.object_id IN ({0})'
  Calls    = 'SELECT DISTINCT d.referencing_id AS id, d.referenced_server_name AS [to_server], d.referenced_database_name AS [to_database], d.referenced_schema_name AS [to_schema], d.referenced_entity_name AS [to_name], o.type_desc AS [to_kind] FROM sys.sql_expression_dependencies d LEFT JOIN sys.objects o ON o.object_id = d.referenced_id WHERE d.referencing_id IN ({0})'
  Triggers = 'SELECT tr.name AS [trigger], s.name AS [schema], t.name AS [table], e.type_desc AS [on], tr.is_instead_of_trigger AS [instead], tr.is_disabled AS [off] FROM sys.triggers tr JOIN sys.trigger_events e ON e.object_id = tr.object_id JOIN sys.objects t ON t.object_id = tr.parent_id JOIN sys.schemas s ON s.schema_id = t.schema_id'
  Synonyms = 'SELECT s.name AS [schema], y.name AS [name], y.base_object_name AS [stands_for] FROM sys.synonyms y JOIN sys.schemas s ON s.schema_id = y.schema_id'
  Sees     = "SELECT HAS_PERMS_BY_NAME(DB_NAME(), 'DATABASE', 'VIEW DEFINITION') AS [text]"
  Jobs     = 'SELECT j.name AS [job], j.enabled, s.step_name AS [step], s.command FROM msdb.dbo.sysjobs j JOIN msdb.dbo.sysjobsteps s ON s.job_id = j.job_id WHERE s.database_name = DB_NAME() ORDER BY j.name, s.step_id'
}

# ---------------------------------------------------------------- the part that touches the server

$notes = New-Object Collections.ArrayList
$until = (Get-Date).AddMinutes($Minutes); $stopped = $false
$worked = [Diagnostics.Stopwatch]::StartNew()
function Note([string]$Text) { [void]$notes.Add($Text); Write-Host "  $Text" }
function Expand([string]$Path) { [Environment]::ExpandEnvironmentVariables($Path) }
# A folder the one way Windows itself writes it. IIS can have C:\PROGRA~1\App or C:\inetpub\..\apps, and every file found under
# it comes back with the full name, so nothing would line up.
function Get-Folder([string]$Path) { $full = [IO.Path]::GetFullPath((Expand $Path)); if ($full.Length -gt 3) { $full.TrimEnd('\', '/') } else { $full } }
# In PowerShell a mistake in one part would end the whole run. Each part says what went wrong, and the rest carries on.
function Try-To([string]$What, [scriptblock]$Do) { try { & $Do } catch { Note "Couldn't $($What): $($_.Exception.Message)" } }
# Under another name until it is whole, so a run that is cut off leaves no half a file that looks finished.
function Write-Whole([string]$To, [scriptblock]$Write) { [void](New-Item -ItemType Directory -Force -Path (Split-Path $To)); & $Write "$To.part"; Move-Item -LiteralPath "$To.part" -Destination $To -Force }
function Save($Rows, [string]$File) { $Rows = @($Rows | Where-Object { $null -ne $_ }); if ($Rows.Count) { Write-Whole (Join-Path $Out $File) { param($to) $Rows | Export-Csv -LiteralPath $to -NoTypeInformation -Encoding UTF8 } } }

# Called after every small piece of work. It waits once there is a fifth of a second to make up for.
$rest = {
  param([int]$AtLeast = 0)
  $ms = $worked.ElapsedMilliseconds
  if ($ms -ge 200 -or $AtLeast) { Start-Sleep -Milliseconds ([Math]::Max((Get-RestMs $ms $Pace), $AtLeast * 1000)); $worked.Restart() }
}
function Test-Stop {
  if ((Get-Date) -lt $until) { return $false }
  if (-not $script:stopped) { $script:stopped = $true; Note "Stopped after $Minutes minutes. Run the same line again with -Continue for the rest." }
  return $true
}

# Everything one database is made of, into its folder. -Ask runs one question and gives back its rows, so all of this but the
# connection can be tried without a server. What an earlier run already wrote is not asked for again.
function Save-Structure([string]$Base, [string]$Dir, [scriptblock]$Ask, [scriptblock]$Rest) {
  $one = ' OPTION (MAXDOP 1)'
  $state = @{ Busy = 0; Skipped = (New-Object Collections.ArrayList) }
  $code = Join-Path $Out "$Dir/code"
  [void](New-Item -ItemType Directory -Force -Path $code)
  $missing = { param($file) -not (Test-Path -LiteralPath (Join-Path $Out "$Dir/$file")) }
  # Something that can't be split. When the server is too busy for it, the rest waits for another run.
  $whole = {
    param($sql)
    $found = New-Object Collections.ArrayList
    Read-InBatches @(0) 1 { param($some) foreach ($r in & $Ask ($sql + $one)) { [void]$found.Add($r) } } $Rest $state
    if ($state.Skipped -contains 0) { $state.Skipped.Remove(0); throw 'it is too busy right now. Run the same line again later with -Continue' }
    $found
  }
  # Something worth having that this sign-in may not be allowed to see. Being too busy still ends it.
  $maybe = { param($what, $do) try { & $do } catch { if ($_.Exception.Message -match 'too busy') { throw }; Note "Couldn't $($what) in $($Base): $($_.Exception.Message)" } }

  if (@(& $whole $Questions.Sees)[0].text -ne 1) { Note "This sign-in can't see the text of the procedures in $Base. It needs VIEW DEFINITION there." }
  if (& $missing 'columns.csv') {
    $tables = @(& $whole $Questions.Tables | ForEach-Object { $_.id }); $columns = New-Object Collections.ArrayList; $keys = New-Object Collections.ArrayList
    Read-InBatches $tables 100 { param($some) foreach ($r in & $Ask (($Questions.Columns -f ($some -join ',')) + $one)) { [void]$columns.Add($r) } } $Rest $state
    Read-InBatches $tables 100 { param($some) foreach ($r in & $Ask (($Questions.Keys -f ($some -join ',')) + $one)) { [void]$keys.Add($r) } } $Rest $state
    Save ($keys | Select-Object table, column, to_table, to_column, on_delete, on_update) "$Dir/keys.csv"
    Save ($columns | Select-Object schema, table, column, type) "$Dir/columns.csv"
  }

  $made = @{}; foreach ($o in & $whole $Questions.Code) { $made[$o.id] = $o }
  $fileOf = { param($o) Join-Path $code ((Get-FreeName "$($o.schema).$($o.name)" @()) + '.sql') }
  $todo = @($made.Values | Where-Object { -not (Test-Path -LiteralPath (& $fileOf $_)) } | Sort-Object id | ForEach-Object { $_.id })
  Read-InBatches $todo 25 {
    param($some)
    foreach ($r in & $Ask (($Questions.Text -f ($some -join ',')) + $one)) {
      $o = $made[$r.id]
      if ($r.text -is [DBNull] -or $null -eq $r.text) { Note "$Base $($o.name) is encrypted or hidden from this sign-in, so what it does can't be read."; continue }
      $sql = "-- $("$($o.kind)".ToLower() -replace '_', ' ')`r`n" + (Hide-Secrets $r.text)
      Write-Whole (& $fileOf $o) { param($to) [IO.File]::WriteAllText($to, $sql) }
    }
  } $Rest $state

  if (& $missing 'calls.csv') {
    & $maybe 'see what calls what (the code says most of it)' {
      $calls = New-Object Collections.ArrayList
      Read-InBatches @($made.Keys | Sort-Object) 50 { param($some) foreach ($r in & $Ask (($Questions.Calls -f ($some -join ',')) + $one)) { $o = $made[$r.id]; [void]$calls.Add([pscustomobject]@{ from = "$($o.schema).$($o.name)"; kind = $o.kind; to_server = $r.to_server; to_database = $r.to_database; to_schema = $r.to_schema; to_name = $r.to_name; to_kind = $r.to_kind }) } } $Rest $state
      Save $calls "$Dir/calls.csv"
    }
  }
  if (& $missing 'triggers.csv') { Save (& $whole $Questions.Triggers | Select-Object schema, table, trigger, on, instead, off) "$Dir/triggers.csv" }
  if (& $missing 'synonyms.csv') { Save (& $whole $Questions.Synonyms | Select-Object schema, name, stands_for) "$Dir/synonyms.csv" }
  if (& $missing 'jobs.csv') {
    & $maybe 'see the jobs the database server runs' { Save (& $whole $Questions.Jobs | ForEach-Object { [pscustomobject]@{ job = $_.job; enabled = $_.enabled; step = $_.step; command = (Hide-Secrets "$($_.command)") } }) "$Dir/jobs.csv" }
  }
  foreach ($id in $state.Skipped) { $what = if ($made.ContainsKey($id)) { $made[$id].name } else { "the table with id $id" }; Note "$Base $what took too long to read, so it was left out." }
}

if ($Library) { return }

if (-not $Out) { throw 'Say where to write: -Out C:\temp\orbit' }
if (-not $Continue -and (Test-Path -LiteralPath $Out) -and (Get-ChildItem -LiteralPath $Out -Force | Select-Object -First 1)) { throw "$Out already has something in it. Give a new folder, or -Continue to carry on where a run stopped." }
# People are using this server: let them go first.
Try-To 'lower its own priority' { [Diagnostics.Process]::GetCurrentProcess().PriorityClass = 'BelowNormal' }
$before = if ($Continue -and (Test-Path -LiteralPath (Join-Path $Out 'collected.json'))) { [IO.File]::ReadAllText((Join-Path $Out 'collected.json')) | ConvertFrom-Json } else { $null }

$places = @()
if (Test-Path -LiteralPath $IisConfig) { Try-To "read IIS's settings (run this as an administrator)" { $script:places = @(Read-Sites ([xml](Get-Content -LiteralPath $IisConfig -Raw))) } }
else { Note 'No IIS settings here, so no sites or logs to read.' }
if ($Site) { $places = @($places | Where-Object { $Site -contains $_.site }) }
$folders = @($places | ForEach-Object { Get-Folder $_.folder } | Select-Object -Unique)
# The whole path, since the parts of Windows that write the files don't know which folder PowerShell is in, and spelled out as the
# sites' folders are: written the short way (C:\PROGRA~1), a folder inside a site would pass for one outside it.
$Out = $full = Get-Folder $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Out)
if ($folders | Where-Object { "$full/" -replace '\\', '/' -like "$($_ -replace '\\', '/')/*" }) { throw "$Out is inside a site, so anybody could open what this writes. Give a folder outside it." }
# A folder inside another one is copied with it.
$tops = @($folders | Where-Object { $f = $_; -not ($folders | Where-Object { $_ -ne $f -and $f.StartsWith($_ + [IO.Path]::DirectorySeparatorChar, 'OrdinalIgnoreCase') }) })
$since = (Get-Date).Date.AddDays(-$Days)
$logs = @{}
foreach ($g in ($places | Group-Object site)) {
  $dir = Expand $g.Group[0].logs
  $logs[$g.Name] = @(if (Test-Path -LiteralPath $dir) { Get-ChildItem -LiteralPath $dir -Filter '*.log' -File | Where-Object { $_.LastWriteTime -ge $since -and $_.LastWriteTime -lt (Get-Date).Date } | Sort-Object LastWriteTime -Descending })   # not today's: IIS is still writing it
}

Write-Host "Sites and the folders behind them:"
$places | ForEach-Object { Write-Host "  $($_.site)  $($_.address)  $(Expand $_.folder)" }
Write-Host "Logs since $($since.ToString('yyyy-MM-dd')):"
$logs.Keys | Sort-Object | ForEach-Object { Write-Host ("  {0}  {1} files, {2:n0} MB" -f $_, $logs[$_].Count, ((@($logs[$_]) | Measure-Object Length -Sum).Sum / 1MB)) }
if ($Database) { Write-Host 'Databases, structure only:'; $Database | ForEach-Object { Write-Host "  $_" } }
Write-Host "It would work at most $Pace% of the time, give a query $Patience seconds, and start nothing new after $Minutes minutes."
if ($Plan) { Write-Host 'That is what it would read. Nothing was written.'; return }

[void](New-Item -ItemType Directory -Force -Path $Out)
$bytes = [Text.Encoding]::GetEncoding(28591)   # one character for each byte, so a file nobody changed comes out as it went in
$left = New-Object Collections.ArrayList
$hidden = 0; $copied = 0; $had = 0; $named = @{}
foreach ($top in $tops) { $named[$top] = Get-FreeName (Split-Path $top -Leaf) @($named.Values) }
:copying foreach ($top in $tops) {
  if (Test-Stop) { break }
  Write-Host "Copying $top"
  if (-not (Test-Path -LiteralPath $top)) { Note "$top isn't there any more."; continue }
  $dirs = New-Object Collections.Stack; $dirs.Push($top)
  while ($dirs.Count) {
    $dir = $dirs.Pop(); $others = @{}; $n = 0
    $from = $dir.Substring($top.Length).TrimStart('\', '/')
    $say = { param($path, $files, $why) [void]$left.Add([pscustomobject]@{ folder = $named[$top]; path = ("$from/$path" -replace '\\', '/').Trim('/') + $(if ($path.EndsWith('/')) { '/' }); files = $files; why = $why }) }
    try {
      # A few at a time, as the disk gives them, instead of the whole folder at once.
      foreach ($item in (New-Object IO.DirectoryInfo($dir)).EnumerateFileSystemInfos()) {
        if (++$n % 500 -eq 0) { & $rest }
        if ($item -is [IO.DirectoryInfo]) {
          # A folder some address points to is a site's own, whatever it is called.
          if ((Test-Skip $item.Name) -and $folders -notcontains $item.FullName) { & $say "$($item.Name)/" '' 'not opened, because of its name' }
          elseif ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { & $say "$($item.Name)/" '' 'a link to another folder' }
          else { $dirs.Push($item.FullName) }
          continue
        }
        $why = Get-SkipReason $item.Name $item.Length
        if ($why -eq 'not code') { $others["*$($item.Extension.ToLower())"] = 1 + $others["*$($item.Extension.ToLower())"]; continue }
        if ($why) { & $say $item.Name 1 $why; continue }
        $to = Join-Path (Join-Path (Join-Path $Out 'code') $named[$top]) $item.FullName.Substring($top.Length).TrimStart('\', '/')
        if ($Continue -and (Test-Path -LiteralPath $to)) { $had++; continue }
        if (Test-Stop) { break copying }
        try {
          $raw = [IO.File]::ReadAllBytes($item.FullName)
          $enc = if ($raw.Length -ge 2 -and $raw[0] -eq 255 -and $raw[1] -eq 254) { [Text.Encoding]::Unicode } else { $bytes }
          $text = $enc.GetString($raw)
          $clean = Hide-Secrets $text
          if ($clean -cne $text) { $hidden++; $raw = $enc.GetBytes($clean) }
          Write-Whole $to { param($part) [IO.File]::WriteAllBytes($part, $raw) }
          $copied++
        } catch { & $say $item.Name 1 $_.Exception.Message }
        & $rest
      }
    } catch { & $say '' '' "couldn't be opened: $($_.Exception.Message)" }
    foreach ($kind in $others.Keys) { & $say $kind $others[$kind] 'not code' }
  }
}
Save ($places | ForEach-Object {
    $f = Get-Folder $_.folder; $top = $tops | Where-Object { $f -eq $_ -or $f.StartsWith($_ + [IO.Path]::DirectorySeparatorChar, 'OrdinalIgnoreCase') } | Select-Object -First 1
    [pscustomobject]@{ site = $_.site; address = $_.address; names = $_.names; code = (('code/' + $named[$top] + $f.Substring($top.Length)) -replace '\\', '/') }
  }) 'sites.csv'
Save $left 'left-out.csv'

$window = @{}
if ($before) { foreach ($p in $before.logs.PSObject.Properties) { $window[$p.Name] = $p.Value } }
foreach ($s in @($logs.Keys | Sort-Object)) {
  if (@($window.Values | Where-Object { $_.site -eq $s }).Count) { continue }
  $dir = Get-FreeName $s @($window.Keys)
  if (-not $logs[$s].Count) { Note "No finished logs for $s in the last $Days days."; continue }
  if (Test-Stop) { break }
  Write-Host "Counting the logs of $s"
  $tally = New-Tally; $n = 0
  # The newest first. When time runs out, what is counted is a shorter stretch, and `from` says how far back it goes.
  foreach ($file in $logs[$s]) {
    if (Test-Stop) { Note "Counted the newest $n of $($logs[$s].Count) logs of $s. For more, run it to a new folder with a higher -Minutes."; break }
    $n++
    Try-To "read $($file.Name)" {
      $reader = New-Object IO.StreamReader((New-Object IO.FileStream($file.FullName, 'Open', 'Read', 'ReadWrite')))
      try { Add-ToTally $tally $reader $rest } finally { $reader.Dispose() }
    }
    & $rest
  }
  Save (Get-PageRows $tally) "logs/$dir/pages.csv"
  Save (Get-MoveRows $tally) "logs/$dir/moves.csv"
  $window[$dir] = [ordered]@{ site = $s; from = $tally.From; to = $tally.To; sessions = $tally.Sessions }
}

Try-To 'list the scheduled tasks' {
  if (-not (Get-Command Get-ScheduledTask -ErrorAction SilentlyContinue)) { Note 'Scheduled tasks weren''t read: this version of Windows can''t list them this way.'; return }
  Write-Host 'Listing the scheduled tasks'
  Save (Get-ScheduledTask | Where-Object { $_.TaskPath -notlike '\Microsoft\*' } | ForEach-Object {
      $t = $_
      $when = @($t.Triggers | Where-Object { $_ } | ForEach-Object { ($_.CimClass.CimClassName -replace '^MSFT_Task|Trigger$', '') + $(if ($_.StartBoundary) { ' from ' + $_.StartBoundary }) + $(if ($_.Repetition -and $_.Repetition.Interval) { ' every ' + $_.Repetition.Interval }) }) -join '; '
      foreach ($a in $t.Actions) { if ($a.PSObject.Properties['Execute']) { [pscustomobject]@{ task = $t.TaskPath + $t.TaskName; when = $when; state = "$($t.State)"; runs = $a.Execute; with = (Hide-Secrets "$($a.Arguments)"); in = $a.WorkingDirectory } } }
    }) 'tasks.csv'
}
Try-To 'list the services' {
  if (-not (Get-Command Get-CimInstance -ErrorAction SilentlyContinue)) { return }
  Save (Get-CimInstance Win32_Service | Where-Object { $_.PathName -and $_.PathName -notmatch '(?i)^"?[a-z]:\\(windows|program files( \(x86\))?\\(microsoft|windows|common files))' } | ForEach-Object { [pscustomobject]@{ service = $_.DisplayName; starts = $_.StartMode; state = $_.State; runs = (Hide-Secrets $_.PathName) } }) 'services.csv'
}

$login = if ($AskLogin -and -not $stopped) { Get-Credential -Message 'A database user who can see the structure' } else { $null }
foreach ($d in $Database) {
  if (Test-Stop) { break }
  $server, $base = $d -split '/', 2
  if (-not $base) { Note "-Database takes server/database; got $d."; continue }
  Write-Host "Reading the structure of $base"
  Try-To "finish reading $base" {
    $b = New-Object Data.SqlClient.SqlConnectionStringBuilder
    $b['Data Source'] = $server; $b['Initial Catalog'] = $base; $b['Application Name'] = 'Orbit collect'; $b['Integrated Security'] = -not $login
    $b['Connect Timeout'] = [Math]::Max(5, $Patience); $b['Pooling'] = $false
    $link = New-Object Data.SqlClient.SqlConnection($b.ConnectionString)
    if ($login) { $login.Password.MakeReadOnly(); $link.Credential = New-Object Data.SqlClient.SqlCredential($login.UserName, $login.Password) }
    $link.Open()
    try {
      # One connection, one question at a time, one processor.
      $ask = {
        param($sql)
        $c = $link.CreateCommand(); $c.CommandText = $sql; $c.CommandTimeout = $Patience
        $t = New-Object Data.DataTable
        try { [void](New-Object Data.SqlClient.SqlDataAdapter($c)).Fill($t) } finally { $c.Dispose() }
        $t.Rows
      }
      [void](& $ask ($Questions.First -f ($Patience * 1000)))
      # Two servers can each have a database by the same name.
      $label = if (@($Database | Where-Object { ($_ -split '/', 2)[1] -eq $base }).Count -gt 1) { "$server-$base" } else { $base }
      Save-Structure $base ('databases/' + (Get-FreeName $label @())) $ask $rest
    } finally { $link.Close(); $link.Dispose() }
  }
}

$about = [ordered]@{ server = $Name; collected = (Get-Date).ToString('yyyy-MM-dd'); finished = -not ($stopped -or @($notes | Where-Object { $_ -match '-Continue' }).Count); files = $copied + $had; files_with_secrets_hidden = $hidden + $(if ($before) { $before.files_with_secrets_hidden } else { 0 }); left_out = $left.Count; logs = $window; log_times = 'UTC'; notes = @($notes) } | ConvertTo-Json -Depth 5
# Set-Content would put a mark at the front that other tools trip over.
[IO.File]::WriteAllText((Join-Path $Out 'collected.json'), $about)
$last = if ($stopped) { 'Not finished: see the last lines above.' } else { 'Done.' }
Write-Host "$last $copied files copied$(if ($had) { ", $had already there" }), $hidden of them with a password or key hidden. Everything is in $Out."
