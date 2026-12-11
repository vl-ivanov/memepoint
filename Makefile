.PHONY: all

up:
	docker compose -f docker-compose.yml up -d

up-prod:
	docker compose -f docker-compose.yml up -d

down:
	docker compose -f docker-compose.yml down

clean:
	docker compose -f docker-compose.yml down -v

build:
	docker compose -f docker-compose.yml up -d --build

seed:
	docker compose -f docker-compose.yml exec frontend node seeds/index.js

shell:
	docker compose -f docker-compose.yml exec frontend sh
