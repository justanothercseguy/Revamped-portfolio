# Shows this folder at http://localhost:4400, on this computer only.
# Start it by double-clicking "Open my portfolio.cmd". Close the window to stop.
$address = 'http://localhost:4400/'
$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
  '.webp' = 'image/webp'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.woff2' = 'font/woff2'
}

$server = New-Object Net.HttpListener
$server.Prefixes.Add($address)
try { $server.Start() } catch {
  Write-Host "Could not start at $address"
  Write-Host 'It may already be running in another window. If so, use the address above.'
  exit
}
Write-Host "Your portfolio is at $address"
Write-Host 'Keep this window open while you look at it. Close it to stop.'
if (-not $env:NO_BROWSER) { Start-Process $address }

while ($server.IsListening) {
  # wait in short steps, so Ctrl+C works
  $next = $server.GetContextAsync()
  while (-not $next.Wait(300)) { }
  $request = $next.Result.Request
  $response = $next.Result.Response
  try {
    $name = [Uri]::UnescapeDataString($request.Url.AbsolutePath).TrimStart('/')
    if ($name -eq '') { $name = 'index.html' }
    $file = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $name))
    if ($file.StartsWith($root) -and [IO.File]::Exists($file)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $type = $types[[IO.Path]::GetExtension($file).ToLower()]
      if (-not $type) { $type = 'application/octet-stream' }
      $response.ContentType = $type
      $response.Headers.Add('Cache-Control', 'no-cache')
      $response.ContentLength64 = $bytes.Length
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $response.StatusCode = 404 }
  } catch { }
  finally { try { $response.Close() } catch { } }
}
