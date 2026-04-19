set shell := ["bash", "-cu"]

default:
    just --list

status:
    git status --short --branch

files:
    rg --files -uu

check-gitops:
    ./scripts/check_gitops.sh

artifact-pack:
    ./scripts/collect_artifacts.sh
