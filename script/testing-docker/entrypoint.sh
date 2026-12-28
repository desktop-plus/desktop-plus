#!/bin/bash

# Exit if any command fails
set -e

cd /app

npm run test:setup
if [[ $# -gt 0 ]]; then
  npm test -- "$@"
else
  npm run test:unit
  npm run test:script
fi

echo '-------------------'
echo 'All tests passed 🎉'
echo '-------------------'
