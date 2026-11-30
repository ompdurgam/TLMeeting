# Ubuntu Deployment Guide — TL Meeting Management Portal

This guide covers deploying **TL Meeting Management Portal** (`tl-portal`) on an **Ubuntu 22.04 / 24.04 LTS** server with **Node.js (>= 22.15)**, **MySQL 8**, **systemd**, and **Nginx + HTTPS**.

---

## 1. Prerequisites & System Packages

Update the server and install **Git**, **MySQL Server**, **Nginx**, and **Certbot**:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential mysql-server nginx certbot python3-certbot-nginx
```

### Install Node.js (>= 22.15)

Using NodeSource (Node.js 22 LTS):

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # Must be >= v22.15.0
npm -v
```

---

## 2. Database Setup (MySQL)

Production mode enforces strict database rules (non-`root` user, password >= 12 characters, and a production database name without `dev`, `uat`, `test`, `demo`, or `sample`).

Log in to MySQL and create the database and dedicated user:

```bash
sudo mysql
```

```sql
CREATE DATABASE tlmeeting_prod CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'tlportal_user'@'localhost' IDENTIFIED BY 'REPLACE_WITH_STRONG_16_CHAR_PASSWORD';
GRANT ALL PRIVILEGES ON tlmeeting_prod.* TO 'tlportal_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

---

## 3. Application Setup

Create an application directory (or deploy user) and clone the repository:

```bash
sudo mkdir -p /opt/tl-portal
sudo chown -R $USER:$USER /opt/tl-portal
git clone https://github.com/ompdurgam/TLMeeting.git /opt/tl-portal
cd /opt/tl-portal
npm ci
```

Create persistent directories for uploaded documents and database backups:

```bash
mkdir -p /opt/tl-portal/.uploads /opt/tl-portal/backups
```

---

## 4. Environment Configuration (`.env.local`)

Copy `.env.example` to `.env.local` and configure it for production:

```bash
cp .env.example .env.local
nano .env.local
```

Recommended production settings:

```dotenv
APP_ENV=production

# Database (must NOT be root; set a strong password >= 12 chars)
DB_HOST=localhost
DB_PORT=3306
DB_NAME=tlmeeting_prod
DB_USER=tlportal_user
DB_PASSWORD=
DB_POOL_SIZE=10

# Public HTTPS URL (https is required in production)
APP_URL=https://tl.example.gov.in
TRUST_PROXY=true

# Security & Sessions
SESSION_IDLE_MINUTES=30
SESSION_MAX_HOURS=12
LOGIN_MAX_ATTEMPTS=5
LOGIN_LOCK_MINUTES=30

# Uploads & Backups
UPLOAD_DIR=/opt/tl-portal/.uploads
UPLOAD_MAX_MB=8
BACKUP_DIR=/opt/tl-portal/backups
BACKUP_KEEP_DAYS=30

# Disable all demo flags in production
DEMO_MODE=false
ALLOW_DEMO_RESET=false
SAMPLE_DATE=false

# AI Provider (optional: gemini or openai-compatible)
AI_PROVIDER=gemini
GEMINI_API_KEY=
```

> **Note:** In `APP_ENV=production`, the app refuses to start if `DEMO_MODE=true`, `SAMPLE_DATE=true`, `ALLOW_DEMO_RESET=true`, `DB_USER=root`, `DB_PASSWORD` is shorter than 12 characters, or `APP_URL` does not start with `https://`.

---

## 5. Run Migrations & Bootstrap Admin

Run the database migrations and seed the initial administrator account:

```bash
cd /opt/tl-portal
npm run db:migrate
npm run db:seed-admin
```

Verify the build passes cleanly:

```bash
npm run build
```

---

## 6. Configure `systemd` Service

Create `/etc/systemd/system/tl-portal.service`:

```bash
sudo nano /etc/systemd/system/tl-portal.service
```

```ini
[Unit]
Description=TL Meeting Management Portal (Next.js)
After=network.target mysql.service
Requires=mysql.service

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/opt/tl-portal
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=/usr/bin/npm run start
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Set ownership and start the service:

```bash
sudo chown -R www-data:www-data /opt/tl-portal
sudo systemctl daemon-reload
sudo systemctl enable tl-portal
sudo systemctl start tl-portal
sudo systemctl status tl-portal
```

Check logs anytime with:

```bash
sudo journalctl -u tl-portal -f
```

---

## 7. Nginx Reverse Proxy & SSL (HTTPS)

Create an Nginx site configuration `/etc/nginx/sites-available/tl-portal`:

```bash
sudo nano /etc/nginx/sites-available/tl-portal
```

```nginx
server {
    listen 80;
    server_name tl.example.gov.in;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Enable the site, remove the default Nginx welcome site, test Nginx, and (if using a domain) issue an SSL certificate with Certbot:

```bash
sudo ln -sf /etc/nginx/sites-available/tl-portal /etc/nginx/sites-enabled/tl-portal
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
# Optional (when using a public domain name):
sudo certbot --nginx -d tl.example.gov.in
```

> **LAN / IP deployments:** Use `server_name _;` (always ending with a semicolon `;`) when serving by IP without a domain name.

Allow HTTP/HTTPS in UFW firewall if enabled:

```bash
sudo ufw allow 'Nginx Full'
```

---

## 8. Backups & Routine Updates

### Database Backups

Run a manual backup (stored in `BACKUP_DIR`):

```bash
cd /opt/tl-portal
sudo -u www-data npm run db:backup
```

To automate daily backups at 2:00 AM via cron (`sudo crontab -u www-data -e`):

```cron
0 2 * * * cd /opt/tl-portal && /usr/bin/npm run db:backup >> /opt/tl-portal/backups/cron.log 2>&1
```

To restore a backup:

```bash
cd /opt/tl-portal
sudo -u www-data npm run db:restore -- backups/<backup-file>.sql.gz
```

### Updating the Application

Run `git pull`, `npm ci`, `db:migrate`, and `build` with `sudo` (because `www-data` has no writable home directory for npm's cache), then restore `www-data` ownership before restarting the service:

```bash
cd /opt/tl-portal
sudo git config --global --add safe.directory /opt/tl-portal
sudo git pull origin main
sudo npm ci
sudo npm run db:migrate
sudo npm run build
sudo chown -R www-data:www-data /opt/tl-portal
sudo systemctl restart tl-portal
```

---

## 9. Troubleshooting & Common Deployment Fixes

If the portal fails to start or Nginx shows the default welcome page, check these common issues:

1. **`sh: 1: next: not found` (`status=127` in `journalctl -u tl-portal`) or `dubious ownership` in Git**
   - Running `sudo -u www-data npm ci` fails because `www-data` has no writable home directory (`/var/www`), leaving `node_modules/.bin/next` missing. Always run `npm ci` and `npm run build` with `sudo` and then restore `www-data` ownership:
     ```bash
     cd /opt/tl-portal
     sudo git config --global --add safe.directory /opt/tl-portal
     sudo npm ci
     sudo npm run build
     sudo chown -R www-data:www-data /opt/tl-portal
     sudo systemctl restart tl-portal
     ```

2. **Stray `ini` line in `/etc/systemd/system/tl-portal.service`**
   - Ensure line 1 of `/etc/systemd/system/tl-portal.service` starts directly with `[Unit]` (no stray `ini` text):
     ```bash
     sudo sed -i '1{/^ini$/d}' /etc/systemd/system/tl-portal.service
     sudo systemctl daemon-reload
     sudo systemctl restart tl-portal
     ```

3. **Nginx shows the default welcome page or fails `nginx -t` (`unknown directive "nginx"`)**
   - Make sure `/etc/nginx/sites-available/tl-portal` starts with `server {` (no stray `nginx` text on line 1), is symlinked in `/etc/nginx/sites-enabled/`, and `default` is removed:
     ```bash
     sudo sed -i '1,3{/^nginx$/d}' /etc/nginx/sites-available/tl-portal
     sudo ln -sf /etc/nginx/sites-available/tl-portal /etc/nginx/sites-enabled/tl-portal
     sudo rm -f /etc/nginx/sites-enabled/default
     sudo nginx -t && sudo systemctl reload nginx
     ```

4. **HTTP LAN / IP deployment without HTTPS (`APP_URL=http://<server-ip>`)**
   - `APP_ENV=production` requires `https://` in `APP_URL`. If deploying on an internal HTTP LAN IP (e.g. `http://192.168.0.126`) before SSL is configured, keep `APP_ENV=development` (or `uat` on a fresh database), set `APP_URL=http://<server-ip>`, and `TRUST_PROXY=true` in `.env.local`, then restart `tl-portal`.
   - Note: Once `db:migrate` runs, the database is stamped with that `APP_ENV` (`This database belongs to <env>, but APP_ENV is <other>` if changed later).

5. **File uploads larger than 1 MB fail (`client intended to send too large body` in Nginx)**
   - Ensure `server_name` in `/etc/nginx/sites-available/tl-portal` ends with a semicolon (`server_name _;` or your domain) so `client_max_body_size 10M;` is parsed properly, and ensure `/opt/tl-portal/.uploads` exists and is owned by `www-data:www-data`:
     ```bash
     sudo mkdir -p /opt/tl-portal/.uploads
     sudo chown -R www-data:www-data /opt/tl-portal/.uploads
     sudo nginx -t && sudo systemctl reload nginx
     ```


