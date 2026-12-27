# Docker deployment

## Standard Docker host

```sh
docker compose up -d --build
```

The app listens on port `8766`.

Point `labels.rixy.be` at the Docker host and use the supplied Nginx config.
Obtain the certificate with Certbot or the Nginx reverse-proxy's ACME manager.

## Home Assistant OS

HAOS normally does not expose Docker Compose directly or a shell for arbitrary
containers. Install a Docker management add-on such as Portainer, then deploy
`compose.yaml` as a stack. The Docker host must be able to reach `labels.rixy.be`
from your LAN and router.

Saved labels are stored in the `label-designer-data` volume.
