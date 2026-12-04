$ErrorActionPreference = 'Stop'
$encoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = $encoding
[Console]::OutputEncoding = $encoding

$cli = $env:ZHIHU_CLI_PATH
if (-not $cli) {
    $homeDir = if ($env:ZHIHU_CLI_HOME) { $env:ZHIHU_CLI_HOME } else { Join-Path $env:LOCALAPPDATA 'ZhihuCLI' }
    $cli = Join-Path $homeDir 'current/zhihu-cli.exe'
    if (-not (Test-Path -LiteralPath $cli -PathType Leaf)) {
        $cli = (Get-Command zhihu-cli -CommandType Application -ErrorAction Stop).Source
    }
}

$secret = Read-Host '输入知乎开放平台 Access Secret（隐藏输入）' -AsSecureString
if (-not $secret.Length) { throw '没有输入 Access Secret。' }
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $result = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) | & $cli auth set --secret-stdin 2>$null
    if ($LASTEXITCODE -ne 0) { throw '写入凭证库前的在线验证未通过，请检查 Access Secret 和网络。' }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    $secret.Dispose()
}
$verification = & $cli auth status --verify 2>$null
if ($LASTEXITCODE -ne 0) { throw '凭证已提交，二次在线验证失败。请核对网络或账号权限。' }
Write-Host '知乎 CLI 凭证已写入系统凭证库并通过在线验证。'
