#!/usr/bin/env bash
set -e

# Configuration
USER="moodtracker"
HOST="${USER}@ssh.pythonanywhere.com"
WEBAPP="moodtracker.pythonanywhere.com"
VENV_PATH="/home/${USER}/.virtualenvs/${WEBAPP}"
REMOTE_DIR="/home/${USER}/mysite"

echo "==> troubleshooting and fixing dependencies on PythonAnywhere..."

ssh "${HOST}" "
    echo 'Checking environment...'
    
    # 1. Install to Virtualenv if it exists
    if [ -f ${VENV_PATH}/bin/activate ]; then
        echo 'Found virtualenv at ${VENV_PATH}'
        source ${VENV_PATH}/bin/activate
        echo 'Installing requirements into virtualenv...'
        pip install Flask flask-cors
        pip install -r ${REMOTE_DIR}/requirements.txt
    else
        echo 'WARNING: Virtualenv not found at ${VENV_PATH}'
    fi
    
    # 2. ALSO Install to user site-packages (fallback)
    # This ensures that if the web app is not using the venv, it still finds the packages.
    echo 'Installing requirements to user site-packages (fallback)...'
    pip3 install --user Flask flask-cors
    pip3 install --user -r ${REMOTE_DIR}/requirements.txt

    # 3. Verify installation
    echo 'Verifying flask_cors installation...'
    python3 -c 'import flask_cors; print(\"flask_cors is importable via python3\")' || echo 'Failed to import flask_cors via python3'
    
    if [ -f ${VENV_PATH}/bin/activate ]; then
        source ${VENV_PATH}/bin/activate
        python -c 'import flask_cors; print(\"flask_cors is importable via virtualenv python\")' || echo 'Failed to import flask_cors via venv python'
    fi

    # 4. Reload Web App
    echo 'Reloading web app...'
    touch ${REMOTE_DIR}/flask_app.py
"

echo "==> Fix attempt complete. Please check your site."
