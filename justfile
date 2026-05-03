set shell := ["bash", "-cu"]

default:
    just --list

status:
    git status --short --branch

files:
    rg --files -uu

test:
    npm test

render-au:
    npm run cli -- au

artifact-pack:
    ./scripts/collect_artifacts.sh
