# Builds the containers here, for a Linux server with x86_64, and brings them there by ssh. The server needs nothing but
# Docker, neither the source nor a registry. Settings: .env, see .env.example. ENV=other.env takes another file

SHELL := /bin/bash
ENV ?= .env
-include $(ENV)

host = $(firstword $(subst /, ,$(subst :, ,$(patsubst https://%,%,$(patsubst http://%,%,$(SERVER_URL))))))
DEPLOY_HOST ?= $(host)
DEPLOY_DIR ?= driftopia
TAG := x86_64
IMAGES := driftopia-web:$(TAG) driftopia-server:$(TAG)
COMPOSE := TAG=$(TAG) docker compose --env-file $(ENV)
# One connection for all steps, so that a password is asked for only once
SSH := ssh -o ControlMaster=auto -o ControlPath=/tmp/driftopia-%C -o ControlPersist=60 $(DEPLOY_HOST)

.PHONY: help settings server images deploy logs tidy

help:
	@echo "make images   build the containers for x86_64"
	@echo "make deploy   build them, bring them to $(or $(DEPLOY_HOST),the server) and start them there"
	@echo "make logs     what they say there"
	@echo "make tidy     delete replaced images of the game there, about 30 MB for every deploy"

settings:
	@test -f $(ENV) || { echo "$(ENV) is missing, copy .env.example"; exit 1; }
	@test -n "$(DEPLOY_HOST)" || { echo "SERVER_URL is missing in $(ENV)"; exit 1; }

# Better to know before everything is built
server: settings
	@$(SSH) 'test "$$(uname -sm)" = "Linux x86_64" || { echo "not a Linux with x86_64: $$(uname -sm)"; exit 1; }; docker compose version && docker info > /dev/null'

images: settings
	DOCKER_DEFAULT_PLATFORM=linux/amd64 BUILDX_NO_DEFAULT_ATTESTATIONS=1 $(COMPOSE) build

deploy: server images
	set -o pipefail; docker save $(IMAGES) | gzip | $(SSH) 'docker load'
	$(SSH) 'umask 077; mkdir -p $(DEPLOY_DIR) && cat > $(DEPLOY_DIR)/compose.yaml' < compose.yaml
	{ cat $(ENV); echo; echo "TAG=$(TAG)"; } | $(SSH) 'umask 077; cat > $(DEPLOY_DIR)/.env'
	$(SSH) 'cd $(DEPLOY_DIR) && docker compose up -d --no-build --wait'
	@echo "Waiting for $(SERVER_URL), the first certificate takes a moment"
	@curl -sSf -o /dev/null --retry 15 --retry-delay 4 --retry-all-errors --max-time 10 $(SERVER_URL)/ 2> /dev/null && echo "It is there: $(SERVER_URL)" || { echo "No answer yet. make logs says why"; exit 1; }

logs: settings
	$(SSH) 'cd $(DEPLOY_DIR) && docker compose logs --tail 50 -f'

# Only what has no name any more and carries the label of the game, see the Dockerfiles
tidy: settings
	$(SSH) 'docker image prune --force --filter label=app=driftopia'
