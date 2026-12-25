param([int]$Port = 8081, [int]$DatabasePort = 55438, [switch]$Verify)
$ErrorActionPreference = 'Stop'
$localDir = Join-Path $PSScriptRoot '.local'
$dataDir = Join-Path $localDir 'postgres'
$pg = (Get-Command pg_ctl.exe -ErrorAction SilentlyContinue).Source
if (!$pg) { $pg = (Get-ChildItem 'C:/Program Files/PostgreSQL/*/bin/pg_ctl.exe' | Sort-Object FullName -Descending | Select-Object -First 1).FullName }
if (!$pg) { throw 'Install PostgreSQL with its command-line tools first.' }
$bin = Split-Path $pg
$maven = (Get-Command mvn.cmd -ErrorAction SilentlyContinue).Source
if (!$maven) { $maven = (Get-ChildItem "$env:USERPROFILE/.m2/wrapper/dists/*/*/*/bin/mvn.cmd" | Sort-Object FullName -Descending | Select-Object -First 1).FullName }
if (!$maven) { throw 'Install Maven 3.9 or add mvn.cmd to PATH.' }
New-Item -ItemType Directory -Force -Path $localDir | Out-Null
foreach ($key in 'database','owner','kitchen','second-owner') {
    $file = Join-Path $localDir "$key.password"
    if (!(Test-Path $file)) { [IO.File]::WriteAllText($file, [Guid]::NewGuid().ToString('N')) }
}
if (!(Test-Path (Join-Path $dataDir 'PG_VERSION'))) {
    & (Join-Path $bin 'initdb.exe') -D $dataDir -U foodix --auth=scram-sha-256 --encoding=UTF8 --locale=C "--pwfile=$localDir/database.password"
    if ($LASTEXITCODE) { throw 'PostgreSQL initialization failed' }
}
& $pg status -D $dataDir | Out-Null
if ($LASTEXITCODE) {
    & $pg start -D $dataDir -l (Join-Path $localDir 'postgres.log') -o "-h 127.0.0.1 -p $DatabasePort" -w
    if ($LASTEXITCODE) { throw 'PostgreSQL startup failed. See .local/postgres.log' }
}
$env:FOODIX_DB_URL = "jdbc:postgresql://127.0.0.1:$DatabasePort/postgres"
$env:FOODIX_DB_USER = 'foodix'
$env:FOODIX_DB_PASSWORD = Get-Content "$localDir/database.password" -Raw
$env:FOODIX_OWNER_PASSWORD = Get-Content "$localDir/owner.password" -Raw
$env:FOODIX_KITCHEN_PASSWORD = Get-Content "$localDir/kitchen.password" -Raw
$env:FOODIX_SECOND_OWNER_PASSWORD = Get-Content "$localDir/second-owner.password" -Raw
$env:SPRING_PROFILES_ACTIVE = 'dev'
if ($Verify) {
    $testDatabase = 'foodix_verify_' + [Guid]::NewGuid().ToString('N')
    $env:PGPASSWORD = $env:FOODIX_DB_PASSWORD
    & (Join-Path $bin 'createdb.exe') -h 127.0.0.1 -p $DatabasePort -U foodix $testDatabase
    if ($LASTEXITCODE) { throw 'Could not create verification database' }
    try {
        $env:FOODIX_DB_URL = "jdbc:postgresql://127.0.0.1:$DatabasePort/$testDatabase"
        & $maven -B -ntp -f "$PSScriptRoot/pom.xml" verify
        $verifyResult = $LASTEXITCODE
    } finally {
        & (Join-Path $bin 'dropdb.exe') -h 127.0.0.1 -p $DatabasePort -U foodix $testDatabase
    }
    exit $verifyResult
}
& $maven -B -ntp -f "$PSScriptRoot/pom.xml" spring-boot:run "-Dspring-boot.run.arguments=--server.address=127.0.0.1 --server.port=$Port"
exit $LASTEXITCODE
