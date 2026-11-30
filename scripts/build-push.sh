#!/usr/bin/env bash
# Builds all container images on Cloud Build and pushes them to Artifact Registry.
#
#   scripts/build-push.sh                # tag = <git sha>-<timestamp>
#   IMAGE_TAG=v1 scripts/build-push.sh   # custom tag
#
# Requires `terraform apply` (registry) to have been run. The tag is saved to
# .build/image-tag and used by scripts/deploy.sh.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

tf_out() { terraform -chdir=terraform output -raw "$1"; }

PROJECT_ID="$(tf_out project_id)"
REGION="$(tf_out region)"
REGISTRY="$(tf_out image_registry)"
GIT_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo local)"
TAG="${IMAGE_TAG:-${GIT_SHA}-$(date +%Y%m%d%H%M%S)}"

echo "==> Building images ${REGISTRY}/*:${TAG}"
# Dedicated build service account and staging bucket (see terraform/cloudbuild.tf).
gcloud builds submit . \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --config cloudbuild.yaml \
  --service-account "$(tf_out cloudbuild_service_account)" \
  --gcs-source-staging-dir "$(tf_out build_staging_dir)" \
  --substitutions "_REGISTRY=${REGISTRY},_TAG=${TAG}"

mkdir -p .build
echo "$TAG" > .build/image-tag
echo "==> Done. Image tag ${TAG} saved to .build/image-tag"
