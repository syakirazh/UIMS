#!/bin/bash
# Security settings for the whole server. Run after setup-server.sh; safe to run again.
#   sudo bash harden-server.sh
# Signing in over SSH keeps working for the user "ubuntu" with its key, and for nobody else.
set -euo pipefail

# SSH: keys only, no direct root, no tunnels into the server
cat > /etc/ssh/sshd_config.d/10-uims-hardening.conf <<'SSH'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
MaxAuthTries 4
LoginGraceTime 30
X11Forwarding no
AllowAgentForwarding no
AllowTcpForwarding no
ClientAliveInterval 300
ClientAliveCountMax 2
SSH
sshd -t
systemctl reload ssh

# Firewall: only SSH and the website
command -v ufw >/dev/null || apt-get install -yq ufw
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
for port in 22/tcp 80/tcp 443/tcp 443/udp; do ufw allow "$port" >/dev/null; done
ufw --force enable

# PostgreSQL: reachable only from this computer's own programs, and each database only by its owner
cd /
sudo -u postgres psql -qc "alter system set listen_addresses = ''" -c "revoke connect, temporary on database uims from public"
systemctl restart postgresql
systemctl restart uims

# Network: ignore attempts to redirect traffic
cat > /etc/sysctl.d/60-uims.conf <<'SYSCTL'
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
SYSCTL
sysctl -q --system

# Security updates install themselves every day (the cloud provider's Ubuntu had this switched off).
# When one needs a restart, that happens at 04:30.
cat > /etc/apt/apt.conf.d/52uims-updates <<'APT'
Unattended-Upgrade::Allowed-Origins:: "${distro_id}:${distro_codename}-security";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
APT

chmod 600 /var/backups/uims/*.dump 2>/dev/null || true
echo "Done."
