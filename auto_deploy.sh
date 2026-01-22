#!/usr/bin/env bash
#
# Auto-deploy to PythonAnywhere for user moodtracker07
# Usage (from project root on your local machine):
#   chmod +x auto_deploy.sh
#   ./auto_deploy.sh
#
# Prereqs:
# - SSH access to PythonAnywhere is configured with your public key.
# - Your project on PythonAnywhere lives at: /home/moodtracker07/mysite
# - Your web app is named: moodtracker07.pythonanywhere.com
#
# What it does:
# 1) rsync code (excluding venv, __pycache__, node_modules, etc.) to your PA home.
# 2) Install/upgrade Python deps on PA via pip.
# 3) Reload the PythonAnywhere web app.

set -euo pipefail

USER="moodtracker"
HOST="${USER}@ssh.pythonanywhere.com"
REMOTE_DIR="/home/${USER}/mysite"
WEBAPP="moodtracker.pythonanywhere.com"
# PythonAnywhere web app virtualenv path (adjust if your venv is in a different location)
VENV_PATH="/home/${USER}/.virtualenvs/${WEBAPP}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}==> Starting deployment to PythonAnywhere...${NC}"

# Check if rsync is available
if ! command -v rsync &> /dev/null; then
    echo -e "${RED}Error: rsync is not installed. Please install it first.${NC}"
    exit 1
fi

# Check if SSH connection works
echo -e "${YELLOW}==> Testing SSH connection...${NC}"
if ! ssh -o ConnectTimeout=5 -o BatchMode=yes "${HOST}" "echo 'SSH connection successful'" 2>/dev/null; then
    echo -e "${RED}Error: Cannot connect to ${HOST}. Please check your SSH configuration.${NC}"
    exit 1
fi

echo -e "${GREEN}==> Syncing code to PythonAnywhere...${NC}"
rsync -avz --delete \
  --exclude '.git' \
  --exclude '.gitignore' \
  --exclude '.venv' \
  --exclude 'venv' \
  --exclude '__pycache__' \
  --exclude '*.pyc' \
  --exclude '*.pyo' \
  --exclude '*.pyd' \
  --exclude '.DS_Store' \
  --exclude '*.log' \
  --exclude 'node_modules' \
  --exclude '.env' \
  --exclude '*.swp' \
  --exclude '*.swo' \
  --exclude '*~' \
  --exclude '.idea' \
  --exclude '.vscode' \
  ./ "${HOST}:${REMOTE_DIR}/"

echo -e "${GREEN}==> Installing/upgrading Python dependencies...${NC}"
# Try multiple venv paths and fallback to system Python
ssh "${HOST}" "cd ${REMOTE_DIR} && \
  if [ -f ${VENV_PATH}/bin/activate ]; then \
    echo 'Using virtualenv at ${VENV_PATH}' && \
    source ${VENV_PATH}/bin/activate && \
    pip install --upgrade pip --quiet && \
    pip install -r requirements.txt --quiet; \
  elif [ -f /home/${USER}/.virtualenvs/mysite/bin/activate ]; then \
    echo 'Using virtualenv at /home/${USER}/.virtualenvs/mysite' && \
    source /home/${USER}/.virtualenvs/mysite/bin/activate && \
    pip install --upgrade pip --quiet && \
    pip install -r requirements.txt --quiet; \
  elif [ -f ${REMOTE_DIR}/venv/bin/activate ]; then \
    echo 'Using virtualenv at ${REMOTE_DIR}/venv' && \
    source ${REMOTE_DIR}/venv/bin/activate && \
    pip install --upgrade pip --quiet && \
    pip install -r requirements.txt --quiet; \
  else \
    echo -e '${YELLOW}⚠️  Virtualenv not found. Using system Python...${NC}' && \
    python3.10 -m pip install --user --upgrade pip --quiet && \
    python3.10 -m pip install --user -r requirements.txt --quiet; \
  fi"

echo -e "${GREEN}==> Reloading PythonAnywhere web app...${NC}"
# Try different methods to reload the web app
if ssh "${HOST}" "command -v pa_reload_webapp &> /dev/null"; then
    ssh "${HOST}" "pa_reload_webapp ${WEBAPP}"
elif ssh "${HOST}" "command -v touch &> /dev/null"; then
    # Alternative: touch the WSGI file to trigger reload
    ssh "${HOST}" "touch ${REMOTE_DIR}/flask_app.py"
    echo -e "${YELLOW}⚠️  pa_reload_webapp not found. Touched flask_app.py. Please reload manually from PythonAnywhere dashboard.${NC}"
else
    echo -e "${YELLOW}⚠️  Could not reload web app automatically. Please reload manually from PythonAnywhere dashboard.${NC}"
fi

echo -e "${GREEN}✅ Deployment complete!${NC}"
echo -e "${GREEN}Visit: https://${WEBAPP}${NC}"
echo -e "${YELLOW}Note: If the site doesn't update, reload it manually from the PythonAnywhere dashboard.${NC}"

