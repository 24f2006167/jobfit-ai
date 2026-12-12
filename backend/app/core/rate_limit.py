import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Tuple

from fastapi import HTTPException, Request, status

from app.config import settings


class InMemoryRateLimiter:
    """Thread-safe fixed-window sliding counter rate limiter by (bucket, client_ip)."""

    def __init__(self) -> None:
        self._hits: Dict[Tuple[str, str], Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def check(self, bucket: str, client_ip: str, limit: int, window_seconds: int = 60) -> None:
        if not settings.RATE_LIMIT_ENABLED:
            return
        now = time.monotonic()
        cutoff = now - window_seconds
        key = (bucket, client_ip)
        with self._lock:
            timestamps = self._hits[key]
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()
            if len(timestamps) >= limit:
                retry_after = max(1, int(window_seconds - (now - timestamps[0])) + 1)
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please slow down and try again shortly.",
                    headers={"Retry-After": str(retry_after)},
                )
            timestamps.append(now)


rate_limiter = InMemoryRateLimiter()


def _extract_client_ip(request: Request) -> str:
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def rate_limit(bucket: str, limit_or_getter, window_seconds: int = 60):
    def _dependency(request: Request) -> None:
        client_ip = _extract_client_ip(request)
        limit = limit_or_getter() if callable(limit_or_getter) else limit_or_getter
        rate_limiter.check(bucket, client_ip, limit, window_seconds)

    return _dependency
