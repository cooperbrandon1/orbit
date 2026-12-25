# Runs collect.ps1 against a real SQL Server and checks what comes back. CI runs it on Windows, where LocalDB is one:
#   sqllocaldb start MSSQLLocalDB; powershell -File test/on-sql-server.ps1
# Everything in the database is made up. It is created here and dropped again.
param([string]$Server = '(localdb)\MSSQLLocalDB')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$collect = Join-Path $root 'plugin/skills/knowledge-discover/collect.ps1'
$name = "OrbitBakery$PID"
$out = Join-Path ([IO.Path]::GetTempPath()) $name

function Open([string]$Database) { $c = New-Object Data.SqlClient.SqlConnection("Data Source=$Server;Initial Catalog=$Database;Integrated Security=True;Connect Timeout=30;Pooling=False"); $c.Open(); $c }
function Run($Link, [string]$Sql, $Within) { $c = $Link.CreateCommand(); $c.CommandText = $Sql; $c.CommandTimeout = 30; if ($Within) { $c.Transaction = $Within }; $c.ExecuteScalar() }
function Same([string]$What, $Got, $Want) { $g = @($Got) -join "`n"; $w = @($Want) -join "`n"; if ($g -cne $w) { throw "$What`n--- got`n$g`n--- wanted`n$w" }; Write-Host "ok  $What" }
function Collect([string]$To, [string[]]$More) { & powershell -NoProfile -NonInteractive -File $collect -Out $To -IisConfig 'none' -Pace 100 -Database "$Server/$name" @More 2>&1 | Out-String }
function Chain([string]$From) { (& node (Join-Path $root 'dist/src/cli.js') procs --schema "db=$dir" --from $From --json | Out-String | ConvertFrom-Json).lines | ForEach-Object { $_.text } }

$master = Open 'master'
[void](Run $master "CREATE DATABASE $name")
try {
  $db = Open $name
  foreach ($s in @(
      'CREATE TABLE tblOrders (OrderID INT PRIMARY KEY, Status CHAR(1))'
      'CREATE TABLE tblLines (OrderID INT NOT NULL CONSTRAINT FK_Lines REFERENCES tblOrders (OrderID) ON DELETE CASCADE, Qty INT)'
      'CREATE TABLE tblAudit (Note VARCHAR(50))'
      'CREATE TABLE tblMail (Msg VARCHAR(50))'
      'CREATE SYNONYM synMail FOR dbo.tblMail'
      'CREATE FUNCTION dbo.fnLoaves (@id INT) RETURNS INT AS BEGIN RETURN (SELECT SUM(Qty) FROM tblLines WHERE OrderID = @id) END'
      'CREATE TRIGGER trg_Audit ON tblOrders FOR UPDATE AS INSERT INTO tblAudit SELECT Status FROM inserted'
      'CREATE TRIGGER trg_Off ON tblOrders FOR DELETE AS DELETE FROM tblMail'
      'DISABLE TRIGGER trg_Off ON tblOrders'
      "CREATE PROCEDURE usp_Tell @id INT AS INSERT INTO synMail SELECT 'loaves ' + CAST(dbo.fnLoaves(@id) AS VARCHAR(9))"
      "CREATE PROCEDURE usp_Close @id INT AS UPDATE tblOrders SET Status = 'C' WHERE OrderID = @id EXEC usp_Tell @id"
      'CREATE PROCEDURE usp_Hidden WITH ENCRYPTION AS SELECT 1 AS One'
    )) { [void](Run $db $s) }

  $said = Collect $out
  Write-Host $said
  $dir = Join-Path $out "databases/$name"
  Same 'it brings back' (Get-ChildItem $dir -Recurse -File | ForEach-Object Name | Sort-Object) (@('calls.csv', 'columns.csv', 'dbo.fnLoaves.sql', 'dbo.trg_Audit.sql', 'dbo.trg_Off.sql', 'dbo.usp_Close.sql', 'dbo.usp_Tell.sql', 'keys.csv', 'synonyms.csv', 'triggers.csv') | Sort-Object)
  Same 'columns' (Import-Csv "$dir/columns.csv" | Where-Object table -eq 'tblOrders' | ForEach-Object { "$($_.schema).$($_.table).$($_.column) $($_.type)" }) 'dbo.tblOrders.OrderID int', 'dbo.tblOrders.Status char'
  Same 'the key that deletes' (Import-Csv "$dir/keys.csv" | ForEach-Object { "$($_.table).$($_.column) $($_.to_table).$($_.to_column) $($_.on_delete)" }) 'tblLines.OrderID tblOrders.OrderID CASCADE'
  Same 'what the server says calls what' (Import-Csv "$dir/calls.csv" | Where-Object from -eq 'dbo.usp_Close' | ForEach-Object to_name | Sort-Object) 'tblOrders', 'usp_Tell'
  if ($said -notmatch 'usp_Hidden is encrypted or hidden') { throw 'It says nothing about the procedure nobody can read.' }
  Same 'closing an order sets off' (Chain 'usp_Close') 'changes tblOrders', 'sets off trg_Audit', 'adds to tblAudit', 'runs usp_Tell', 'adds to tblmail', 'uses fnLoaves', 'reads tblLines'
  Same 'saving to orders sets off' (Chain 'tblOrders') 'changing a row', 'sets off trg_Audit', 'adds to tblAudit', 'deleting a row', '(trg_Off would run here, and somebody switched it off)', 'deletes the rows of tblLines that point to it'

  # Now do it, and see that the database does what was read out of it.
  [void](Run $db "INSERT INTO tblOrders VALUES (1, 'N'); INSERT INTO tblLines VALUES (1, 12); EXEC usp_Close 1; DELETE FROM tblOrders")
  Same 'and that is what happens' (Run $db "SELECT CONCAT((SELECT COUNT(*) FROM tblAudit), ' audited, ', (SELECT Msg FROM tblMail), ', ', (SELECT COUNT(*) FROM tblLines), ' lines left')") '1 audited, loaves 12, 0 lines left'

  # Somebody is changing a table and hasn't finished. Whoever asks about that table has to wait for them, so it must not.
  $hold = $db.BeginTransaction()
  [void](Run $db 'ALTER TABLE tblOrders ADD Baker INT' $hold)
  $clock = [Diagnostics.Stopwatch]::StartNew()
  $said = Collect "$out-busy" @('-Patience', '2')
  Write-Host $said
  Same 'it gives up on a lock' ([bool]($said -match 'too busy right now\. Run the same line again later with -Continue')) $true
  Write-Host "    after $([int]$clock.Elapsed.TotalSeconds) seconds"
  $hold.Rollback()
  $said = Collect "$out-busy" @('-Continue')
  Same 'and does the rest once they are done' ([IO.File]::ReadAllText("$out-busy/collected.json") | ConvertFrom-Json).finished $true
  $db.Close()
} finally {
  [void](Run $master "ALTER DATABASE $name SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE $name")
  $master.Close()
  Remove-Item "$out*" -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Host 'All of it, on a real SQL Server.'
