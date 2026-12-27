# Vintage Label Studio

A LAN label designer for MXW01 thermal printers. It runs in Chrome or Edge on
Windows and Chrome on Android. Labels can be saved by name in Docker volume
storage and loaded from any device on the network.

## Docker

```sh
docker compose up -d --build
```

The app listens on port `8766`.

## HTTPS

Chrome Web Bluetooth requires HTTPS outside `localhost`. Put the app behind
Nginx or another reverse proxy on `https://labels.rixy.be` and proxy to
`http://label-designer:8766`.

Use `nginx/labels.rixy.be.conf` as a starting Nginx configuration.
Obtain a valid certificate with Let's Encrypt/ACME.

## Home Assistant OS

HAOS does not expose standard Docker Compose directly. Install a Docker
management add-on such as Portainer and deploy `compose.yaml` as a stack.

A local WYSIWYG label designer for the MXW01 thermal printer.

## Run

```powershell
py C:\kitty\label-designer\serve.py
```

Open **http://127.0.0.1:8765** in Chrome or Edge.

The server listens on all network interfaces. Other devices can open:

```text
http://192.168.103.118:8765
```

Windows Firewall may block the first LAN connection. Allow inbound TCP port
8765 for the Private profile when prompted or by running an elevated terminal:

```powershell
New-NetFirewallRule -DisplayName "Vintage Label Studio" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 8765 -Profile Private
```

## Print

1. Close the Labelife/Fun Print app on your phone.
2. Turn on the MXW01.
3. Click **Connect MXW01**.
4. Choose the printer in the browser device chooser.
5. Design and print.

Web Bluetooth requires a secure local origin and is supported by Chrome/Edge.
The app does not require Node or a package install.
