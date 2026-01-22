#!/usr/bin/env bash
#
# Manual dependency installation script for PythonAnywhere
# Run this on PythonAnywhere console or via SSH if auto_deploy.sh doesn't work
#
# Usage on PythonAnywhere:
#   bash install_deps_pa.sh
#   OR
#   source ~/.virtualenvs/moodtracker.pythonanywhere.com/bin/activate
#   pip install -r requirements.txt

cd /home/moodtracker/mysite

# Try to find and use the web app virtualenv
VENV_PATH="/home/moodtracker/.virtualenvs/moodtracker.pythonanywhere.com"

if [ -f "${VENV_PATH}/bin/activate" ]; then
    echo "==> Using virtualenv at ${VENV_PATH}"
    source "${VENV_PATH}/bin/activate"
    pip install --upgrade pip
    pip install -r requirements.txt
    echo "✅ Dependencies installed in virtualenv"
else
    echo "⚠️  Virtualenv not found. Checking alternative locations..."
    
    # Try common PythonAnywhere venv locations
    if [ -f "/home/moodtracker/venv/bin/activate" ]; then
        echo "==> Using venv at /home/moodtracker/venv"
        source /home/moodtracker/venv/bin/activate
        pip install --upgrade pip
        pip install -r requirements.txt
    else
        echo "⚠️  No virtualenv found. Installing with --user flag..."
        python3.10 -m pip install --user --upgrade pip
        python3.10 -m pip install --user -r requirements.txt
        echo "✅ Dependencies installed for user"
    fi
fi

echo ""
echo "Next steps:"
echo "1. Reload your web app: pa_reload_webapp moodtracker.pythonanywhere.com"
echo "2. Check error logs if issues persist"

