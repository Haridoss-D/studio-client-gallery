#!/usr/bin/env bash
# Render runs this every time the backend is deployed.
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate
