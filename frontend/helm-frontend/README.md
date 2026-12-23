# Cambodia Weather Next.js Frontend — Helm Chart

Deploys the Next.js standalone frontend onto your Kubernetes cluster behind **Traefik Gateway API** (`traefik/traefik-gateway`) with wildcard HTTPS (`*.seang.shop`), HPA autoscaling, and SSE timeout support.

## 1. Build & Push Docker Image

From `hackathon-frontend/frontend`:

```bash
docker build -t ghcr.io/seang454/hackathon-frontend:latest \
  --build-arg NEXT_PUBLIC_API_URL=https://backend-weather.seang.shop/api/v1 .

docker push ghcr.io/seang454/hackathon-frontend:latest
```

## 2. Deploy with Helm

```bash
helm upgrade --install weather-frontend ./helm-frontend \
  -n weather --create-namespace \
  --set image.tag=latest
```

## 3. Verify Rollout

```bash
kubectl -n weather get pods,svc,hpa,httproute
curl -I https://weather-forecast.seang.shop
```
