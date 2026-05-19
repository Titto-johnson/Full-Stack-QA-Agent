$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root "server.out.log"
$err = Join-Path $root "server.err.log"
$bundledNode = "C:\Users\titto\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
$node = if (Test-Path $bundledNode) { $bundledNode } else { "node" }

if (Test-Path $out) { Clear-Content $out }
if (Test-Path $err) { Clear-Content $err }

$info = New-Object System.Diagnostics.ProcessStartInfo
$info.FileName = $node
$info.Arguments = "src/server.js"
$info.WorkingDirectory = $root
$info.UseShellExecute = $false
$info.CreateNoWindow = $true
$info.RedirectStandardOutput = $true
$info.RedirectStandardError = $true

$pathValue = [Environment]::GetEnvironmentVariable("Path", "Process")
if (-not $pathValue) {
  $pathValue = [Environment]::GetEnvironmentVariable("PATH", "Process")
}
if ($info.EnvironmentVariables -and $pathValue) {
  if ($info.EnvironmentVariables.ContainsKey("PATH")) { $info.EnvironmentVariables.Remove("PATH") }
  if ($info.EnvironmentVariables.ContainsKey("Path")) { $info.EnvironmentVariables.Remove("Path") }
  $info.EnvironmentVariables.Add("Path", $pathValue)
}

$process = [System.Diagnostics.Process]::Start($info)
Start-Sleep -Milliseconds 800

$stdout = $process.StandardOutput.ReadLine()
if ($stdout) {
  Add-Content -Path $out -Value $stdout
}

if ($process.HasExited) {
  $stderr = $process.StandardError.ReadToEnd()
  if ($stderr) {
    Add-Content -Path $err -Value $stderr
  }
  Write-Output "Server exited. Check server.err.log."
  exit 1
}

Write-Output "QA Agent Platform server started with PID $($process.Id)."
