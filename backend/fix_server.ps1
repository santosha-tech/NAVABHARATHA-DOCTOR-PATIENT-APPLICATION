$path = "c:\TokenBoy user\Tokensboy-backend\server.js"
$c = Get-Content $path
$new = $c[0..3050] + $c[3152..($c.Count-1)]
$new | Set-Content $path
write-host "Fixed server.js"
