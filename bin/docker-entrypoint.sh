#!/bin/sh
# Starts as root only to take over the folders the app writes to, then runs
# the command as the user app. Root leaves files there when the server rolls
# back to an image that ran as root, or when an administrator restores a
# backup, and Docker creates a missing mounted folder as root.
set -e

if [ "$(id -u)" = 0 ]; then
  # -h changes a link itself, not the file it points to.
  find staticfiles mediafiles private_media ! -user app -exec chown -h app:app {} +
  # setpriv, unlike USER in the Dockerfile, keeps root's HOME.
  export HOME=/home/app
  exec setpriv --reuid=app --regid=app --init-groups --no-new-privs -- "$@"
fi
exec "$@"
