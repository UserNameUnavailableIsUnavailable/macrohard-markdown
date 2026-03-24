$Env:NUXT_SERVER_ROOT = "$PSScriptRoot/public/"
$Env:NUXT_DOCUMENT_ROOT = "$PSScriptRoot/payload"
$Env:NUXT_SEO = "true"
$Env:NUXT_PROTOCOL = "http"
$Env:NUXT_OUTBOUND_PORT = "3000"
$Env:NUXT_SERVER_NAME = "localhost"
npm run dev