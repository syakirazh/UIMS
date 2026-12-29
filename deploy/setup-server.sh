#!/bin/bash
# Prepares an Ubuntu server for UIMS and starts it. Safe to run again, also to install a newer version.
#   sudo bash setup-server.sh <host name> <folder with server/, shared/, deploy/ and the package files> <PROXY_KEY_HASH>
# The hash is the SHA-256 of the PROXY_KEY secret in the Cloudflare project.
set -euo pipefail
host="$1"; source="$2"; key_hash="$3"
export DEBIAN_FRONTEND=noninteractive

if [ ! -f /etc/caddy/uims.caddy ] && ss -Hltn '( sport = :80 or sport = :443 )' | grep -q .; then
  echo "Something else already uses port 80 or 443. Nothing was changed."; exit 1
fi

# Ubuntu's own packages, so its automatic security updates cover them (needs Node.js 22 or newer: Ubuntu 26.04)
apt-get update -q
apt-get install -yq --no-install-recommends nodejs npm postgresql caddy

# The server signs in to PostgreSQL as the system user "uims", so there is no database password
id uims >/dev/null 2>&1 || useradd --system --home-dir /opt/uims --shell /usr/sbin/nologin uims
cd /
sudo -u postgres psql -tAc "select 1 from pg_roles where rolname = 'uims'" | grep -q 1 || sudo -u postgres createuser uims
sudo -u postgres psql -tAc "select 1 from pg_database where datname = 'uims'" | grep -q 1 || sudo -u postgres createdb -O uims uims

(umask 077; printf 'DATABASE_URL=socket://uims@/var/run/postgresql?db=uims\nPROXY_KEY_HASH=%s\n' "$key_hash" > /etc/uims.env)

mkdir -p /opt/uims
rm -rf /opt/uims/server /opt/uims/shared
cp -r "$source"/{server,shared,package.json,package-lock.json} /opt/uims/
(cd /opt/uims && npm ci --omit=dev --no-audit --no-fund)
chmod -R a+rX /opt/uims

# "sudo uims-admin create-admin ..." and the other commands in server/manage.ts
cat > /usr/local/bin/uims-admin <<'ADMIN'
#!/bin/bash
cd /opt/uims && exec sudo -u uims env "$(grep ^DATABASE_URL= /etc/uims.env)" ./node_modules/.bin/tsx server/manage.ts "$@"
ADMIN
chmod 755 /usr/local/bin/uims-admin

# A copy of the database every night, kept for 14 days
install -d -o postgres -g postgres -m 700 /var/backups/uims
cat > /etc/cron.d/uims-backup <<'CRON'
15 3 * * * postgres umask 077 && pg_dump -Fc uims > /var/backups/uims/$(date +\%F).dump && find /var/backups/uims -name '*.dump' -mtime +14 -delete
CRON

cp "$source/deploy/uims.service" /etc/systemd/system/uims.service
systemctl daemon-reload
systemctl enable -q uims
systemctl restart uims

cat > /etc/caddy/uims.caddy <<CADDY
{
	servers {
		timeouts {
			read_header 10s
			read_body 2m
			idle 2m
		}
	}
}
$host {
	request_body {
		max_size 2MB
	}
	header -Server
	reverse_proxy 127.0.0.1:4000
}
CADDY
caddy validate --adapter caddyfile --config /etc/caddy/uims.caddy >/dev/null 2>&1 || { echo "The Caddy settings are not valid."; exit 1; }
if ! grep -q 'import uims.caddy' /etc/caddy/Caddyfile; then
  # The Caddyfile that comes with Caddy only shows a welcome page on port 80
  cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.before-uims
  echo 'import uims.caddy' > /etc/caddy/Caddyfile
fi
systemctl reload-or-restart caddy

sleep 3
systemctl --no-pager --lines=5 status uims
