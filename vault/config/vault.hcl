# Save secrets in a folder on disk (this folder is a Docker volume).
storage "file" {
  path = "/vault/file"
}

# Vault listens on port 8200 inside Docker.
# TLS is off here because Vault is only on the private network.
listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = true
}

ui            = true
disable_mlock = true
