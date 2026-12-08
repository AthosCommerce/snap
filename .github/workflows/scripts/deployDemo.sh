#!/usr/bin/env bash
# deploys the built demo to s3://$AWS_BUCKET/<site>/<name> for each name given, then invalidates those CDN paths
# usage: AWS_BUCKET=... AWS_DISTRIBUTION_ID=... deployDemo.sh <name> [<name>...]
set -euo pipefail

if [ "$#" -eq 0 ]; then
	echo "deployDemo.sh did not receive a name" >&2
	exit 1
fi

export AWS_MAX_ATTEMPTS=9

demo=packages/snap-preact-demo

# check every name before syncing anything - an empty name would sync into the root of each site
for name in "$@"; do
	if [ -z "$name" ]; then
		echo "deployDemo.sh received an empty name" >&2
		exit 1
	fi
done

paths=()

for name in "$@"; do
	for site in snap templates hybrid; do
		for dir in "$demo/$site/dist" "$demo/public/$site" "$demo/public/shared"; do
			aws s3 sync --acl public-read "$dir" "s3://$AWS_BUCKET/$site/$name"
		done

		paths+=("/$site/$name/*")
	done
done

aws cloudfront create-invalidation --distribution-id "$AWS_DISTRIBUTION_ID" --paths "${paths[@]}"
