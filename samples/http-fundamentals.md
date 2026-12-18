# HTTP Fundamentals & Web Architecture

## Unit 1: Request-Response Model & Statelessness
HTTP is an application-layer protocol built on a client-server request-response model. Each HTTP request is independent and stateless: servers do not retain session state between requests unless cookies, bearer tokens, or session IDs are supplied.

## Unit 2: HTTP Methods
- GET: Retrieves a representation. Safe and idempotent.
- POST: Submits data to create a resource or run processing. Neither safe nor idempotent.
- PUT: Replaces the target resource completely. Idempotent, not safe.
- PATCH: Partially modifies a resource.
- DELETE: Removes the target resource. Idempotent.
- HEAD: Same as GET but omits response body.
- OPTIONS: Inspects communication options (CORS preflight).

## Unit 3: Status Codes, Headers & TLS
- 2xx Success (200 OK, 201 Created, 204 No Content)
- 3xx Redirect (301 Moved Permanently, 304 Not Modified)
- 4xx Client Error (400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 429 Too Many Requests)
- 5xx Server Error (500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable)
- Caching uses Cache-Control (no-store, no-cache, max-age) and conditional ETag / If-None-Match headers.
- HTTPS secures HTTP using TLS for confidentiality, integrity, and X.509 server authentication.
