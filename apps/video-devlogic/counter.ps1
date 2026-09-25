$c = Get-Content "script-en.md" -Raw
$idx = $c.IndexOf("<-->")
Write-Output ("Found at index: " + $idx)
$parts = $c.Split("@("<-->")@")
$parts | ForEach-Object { $_.Trim().Length }
