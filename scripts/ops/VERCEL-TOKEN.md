# Añade este secreto mientras dure una urgencia de deploy (PR temporal).
# `vercel deploy --prod` en local falla en Windows por symlinks de funciones (EPERM)
# y la API v13 re-empaqueta los ficheros inline dentro de "src/".
VERCEL_TOKEN=
