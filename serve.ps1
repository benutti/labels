$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:8765/")
$listener.Prefixes.Add("http://192.168.103.118:8765/")

try {
    $listener.Start()
    Write-Output "Vintage Label Studio:"
    Write-Output "  http://127.0.0.1:8765"
    Write-Output "  http://192.168.103.118:8765"

    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $relative = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart('/'))
        if (-not $relative) { $relative = 'index.html' }
        $path = [System.IO.Path]::GetFullPath((Join-Path $root $relative))

        if (-not $path.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $path -PathType Leaf)) {
            $context.Response.StatusCode = 404
            $context.Response.Close()
            continue
        }

        $bytes = [System.IO.File]::ReadAllBytes($path)
        $extension = [System.IO.Path]::GetExtension($path).ToLowerInvariant()
        $context.Response.ContentType = switch ($extension) {
            '.html' { 'text/html; charset=utf-8' }
            '.css'  { 'text/css; charset=utf-8' }
            '.js'   { 'text/javascript; charset=utf-8' }
            '.svg'  { 'image/svg+xml' }
            '.png'  { 'image/png' }
            default { 'application/octet-stream' }
        }
        $context.Response.Headers['Cache-Control'] = 'no-store'
        $context.Response.ContentLength64 = $bytes.Length
        $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        $context.Response.OutputStream.Close()
    }
}
finally {
    if ($listener.IsListening) { $listener.Stop() }
}
