/**
 * Categorized Docker CLI & Compose Cheat Sheet data.
 */
'use strict';

module.exports = {
  title: 'Docker Command Cheat Sheet',
  subtitle: 'Copy-ready commands organized by workflow — works completely offline.',
  categories: [
    {
      id: 'basics',
      title: 'Setup & System',
      icon: 'sparkles',
      items: [
        { cmd: 'docker version', desc: 'Show client and daemon engine versions', example: 'docker version' },
        { cmd: 'docker info', desc: 'Display system-wide info (storage driver, CPUs, memory, running containers)', example: 'docker info' },
        { cmd: 'docker system df', desc: 'Inspect disk usage across images, containers, volumes, and build cache', example: 'docker system df -v' },
        { cmd: 'docker system prune', desc: 'Remove all stopped containers, unused networks, and dangling images', example: 'docker system prune -a --volumes' },
        { cmd: 'docker context ls', desc: 'List configured Docker contexts (local, remote SSH, cloud)', example: 'docker context ls' },
      ],
    },
    {
      id: 'images',
      title: 'Images & Registries',
      icon: 'layers',
      items: [
        { cmd: 'docker pull <image>:<tag>', desc: 'Download an image from Docker Hub or a custom registry', example: 'docker pull nginx:1.27-alpine' },
        { cmd: 'docker images', desc: 'List local images with repository, tag, ID, and size', example: 'docker images --format "table {{.Repository}}:{{.Tag}}\\t{{.Size}}"' },
        { cmd: 'docker build -t <name>:<tag> .', desc: 'Build a container image from a Dockerfile in the current directory', example: 'docker build -t my-api:1.0 .' },
        { cmd: 'docker tag <src> <target>', desc: 'Create a new tag alias pointing to an existing image', example: 'docker tag my-api:1.0 ghcr.io/org/my-api:1.0' },
        { cmd: 'docker push <image>:<tag>', desc: 'Upload a tagged image to a container registry', example: 'docker push ghcr.io/org/my-api:1.0' },
        { cmd: 'docker history <image>', desc: 'Show the layer-by-layer build history and sizes', example: 'docker history --no-trunc nginx:alpine' },
        { cmd: 'docker rmi <image>', desc: 'Remove one or more local images', example: 'docker rmi my-api:old' },
      ],
    },
    {
      id: 'containers',
      title: 'Containers Lifecycle',
      icon: 'box',
      items: [
        { cmd: 'docker run -d --name <n> -p 8080:80 <img>', desc: 'Start a named container in detached mode with port mapping', example: 'docker run -d --name web -p 8080:80 nginx:alpine' },
        { cmd: 'docker run -it --rm <img> sh', desc: 'Launch an interactive ephemeral shell that auto-deletes on exit', example: 'docker run -it --rm alpine sh' },
        { cmd: 'docker ps -a', desc: 'List all containers (running and stopped)', example: 'docker ps -a' },
        { cmd: 'docker logs -f --tail 100 <container>', desc: 'Stream live container stdout/stderr logs', example: 'docker logs -f --tail 50 web' },
        { cmd: 'docker exec -it <container> sh', desc: 'Open a shell or run a command inside a running container', example: 'docker exec -it web nginx -t' },
        { cmd: 'docker stop <container>', desc: 'Gracefully stop a container (SIGTERM, then SIGKILL after timeout)', example: 'docker stop web' },
        { cmd: 'docker start / restart <container>', desc: 'Start a stopped container or restart a running one', example: 'docker restart web' },
        { cmd: 'docker rm -f <container>', desc: 'Remove a container (add -f to force-remove while running)', example: 'docker rm -f web' },
        { cmd: 'docker cp <src> <dest>', desc: 'Copy files between the host machine and a container', example: 'docker cp web:/etc/nginx/nginx.conf ./nginx.conf' },
        { cmd: 'docker stats', desc: 'Live stream of CPU, memory, network, and block I/O usage', example: 'docker stats --no-stream' },
        { cmd: 'docker inspect <container>', desc: 'Print low-level JSON metadata (IP, mounts, env, health)', example: 'docker inspect -f "{{.State.Health.Status}}" web' },
      ],
    },
    {
      id: 'storage',
      title: 'Volumes & Storage',
      icon: 'database',
      items: [
        { cmd: 'docker volume create <name>', desc: 'Create a Docker-managed named volume for persistent data', example: 'docker volume create pgdata' },
        { cmd: 'docker volume ls', desc: 'List all volumes on the host', example: 'docker volume ls' },
        { cmd: 'docker run -v <vol>:/path <img>', desc: 'Mount a named volume into a container path', example: 'docker run -d -v pgdata:/var/lib/postgresql/data postgres:16-alpine' },
        { cmd: 'docker run -v "$(pwd)":/app <img>', desc: 'Bind-mount current host directory for live dev reloading', example: 'docker run -it -v "$(pwd)":/app -w /app node:22-alpine sh' },
        { cmd: 'docker run --mount type=tmpfs,destination=/cache', desc: 'Mount an ephemeral in-memory filesystem (never written to disk)', example: 'docker run -d --mount type=tmpfs,destination=/tmp nginx:alpine' },
        { cmd: 'docker volume prune', desc: 'Remove unused local volumes not attached to any container', example: 'docker volume prune' },
      ],
    },
    {
      id: 'networking',
      title: 'Networking',
      icon: 'network',
      items: [
        { cmd: 'docker network create <name>', desc: 'Create a user-defined bridge network with built-in DNS', example: 'docker network create app-net' },
        { cmd: 'docker network ls', desc: 'List all Docker networks (bridge, host, none, custom)', example: 'docker network ls' },
        { cmd: 'docker run --network <net> --name api <img>', desc: 'Attach a container so peers can resolve it by hostname "api"', example: 'docker run -d --network app-net --name api my-api:1.0' },
        { cmd: 'docker network connect <net> <container>', desc: 'Dynamically attach a running container to another network', example: 'docker network connect app-net redis' },
        { cmd: 'docker network inspect <net>', desc: 'View subnet, gateway, and all connected containers with IPs', example: 'docker network inspect app-net' },
        { cmd: 'docker port <container>', desc: 'Show published port mappings for a container', example: 'docker port web' },
      ],
    },
    {
      id: 'compose',
      title: 'Docker Compose',
      icon: 'cubes',
      items: [
        { cmd: 'docker compose up -d --build', desc: 'Build images and start all services in detached mode', example: 'docker compose up -d --build' },
        { cmd: 'docker compose ps', desc: 'Show status, health, and ports for services in the stack', example: 'docker compose ps' },
        { cmd: 'docker compose logs -f <service>', desc: 'Follow combined or per-service logs', example: 'docker compose logs -f api' },
        { cmd: 'docker compose exec <service> sh', desc: 'Run an interactive shell inside a Compose service', example: 'docker compose exec db psql -U postgres' },
        { cmd: 'docker compose watch', desc: 'Sync source files or rebuild automatically during development', example: 'docker compose watch' },
        { cmd: 'docker compose down -v', desc: 'Stop & remove containers, networks, and named volumes', example: 'docker compose down' },
        { cmd: 'docker compose config', desc: 'Validate and render the merged Compose configuration', example: 'docker compose config --services' },
      ],
    },
    {
      id: 'buildkit',
      title: 'BuildKit & Multi-Arch',
      icon: 'cpu',
      items: [
        { cmd: 'docker buildx create --use', desc: 'Create and activate a BuildKit builder for multi-platform builds', example: 'docker buildx create --name multi --use' },
        { cmd: 'docker buildx build --platform linux/amd64,linux/arm64 --push .', desc: 'Build and push a single manifest supporting Intel & Apple Silicon', example: 'docker buildx build --platform linux/amd64,linux/arm64 -t org/app:1.0 --push .' },
        { cmd: 'docker build --no-cache -t <img> .', desc: 'Force a completely fresh build ignoring cached layers', example: 'docker build --no-cache -t my-api:1.0 .' },
        { cmd: 'docker build --secret id=npm,src=.npmrc .', desc: 'Pass build-time secrets safely without baking them into layers', example: 'docker build --secret id=token,env=API_TOKEN .' },
        { cmd: 'docker buildx bake', desc: 'Orchestrate multiple image builds declaratively from HCL/Compose', example: 'docker buildx bake --print' },
      ],
    },
    {
      id: 'security',
      title: 'Security & Hardening',
      icon: 'shield',
      items: [
        { cmd: 'docker run --read-only --tmpfs /tmp <img>', desc: 'Run with an immutable root filesystem to stop tampering', example: 'docker run -d --read-only --tmpfs /tmp nginx:alpine' },
        { cmd: 'docker run --cap-drop=ALL --cap-add=NET_BIND_SERVICE', desc: 'Drop all Linux capabilities and add back only what is needed', example: 'docker run -d --cap-drop=ALL --cap-add=NET_BIND_SERVICE my-api' },
        { cmd: 'docker run --security-opt no-new-privileges:true', desc: 'Prevent processes inside container from escalating privileges', example: 'docker run -d --security-opt no-new-privileges:true my-api' },
        { cmd: 'docker run --memory=512m --cpus=1.0 <img>', desc: 'Enforce strict memory and CPU limits to prevent noisy neighbors', example: 'docker run -d --memory=512m --cpus=1.0 my-api' },
        { cmd: 'docker scout cves <image>', desc: 'Scan an image for known CVEs and get remediation suggestions', example: 'docker scout cves nginx:alpine' },
      ],
    },
  ],
};
