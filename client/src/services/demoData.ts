import type { Difficulty, QuizQuestion, QuizSession } from "../types/quiz";
import { createId } from "../utils/formatters";

export const SAMPLE_HTTP_NOTES = `# HTTP Fundamentals & Web Architecture

## 1. Request-Response Model & Statelessness
Hypertext Transfer Protocol (HTTP) is an application-layer protocol built on a client-server request-response model. Each HTTP request is independent and stateless: the server does not automatically retain session state between two requests unless mechanisms such as cookies, authorization tokens, or session identifiers are explicitly transmitted.

## 2. HTTP Methods and Semantics
- GET: Retrieves a representation of a resource. Safe and idempotent; should not modify server state.
- POST: Submits data to create a new resource or trigger processing. Neither safe nor idempotent.
- PUT: Replaces a target resource completely at a known URI. Idempotent but not safe.
- PATCH: Applies partial modifications to a resource.
- DELETE: Removes the target resource. Idempotent.
- HEAD: Identical to GET, except the server omits the response body and returns only status and headers.
- OPTIONS: Describes communication options (used heavily in CORS preflight checks).

Safety means a method does not alter server state. Idempotency means executing the exact same request multiple times produces the same server state as executing it once (ignoring status codes like 404 on a repeated DELETE).

## 3. HTTP Status Code Categories
- 1xx (Informational): 100 Continue, 101 Switching Protocols.
- 2xx (Success): 200 OK, 201 Created, 204 No Content.
- 3xx (Redirection): 301 Moved Permanently, 302 Found, 304 Not Modified.
- 4xx (Client Error): 400 Bad Request, 401 Unauthorized (authentication required), 403 Forbidden (authenticated but lacks permission), 404 Not Found, 429 Too Many Requests.
- 5xx (Server Error): 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout.

## 4. Headers, Caching, and Content Negotiation
HTTP headers pass metadata between client and server.
- Content-Type & Accept: Enable content negotiation (e.g., application/json).
- Cache-Control: Directives such as max-age=3600, no-store (never cache), and no-cache (revalidate before reuse).
- ETag & If-None-Match: Conditional validation allowing servers to reply with 304 Not Modified without resending the body.

## 5. HTTP Versions & HTTPS (TLS)
HTTP/1.1 introduced persistent connections (keep-alive) and pipelining, though head-of-line (HOL) blocking remained at the application layer.
HTTP/2 introduced binary framing, header compression (HPACK), and stream multiplexing over a single TCP connection.
HTTP/3 runs over QUIC (UDP-based) to eliminate TCP-level head-of-line blocking and speed up connection establishment with 0-RTT/1-RTT handshakes.
HTTPS wraps HTTP inside TLS (Transport Layer Security), providing confidentiality (symmetric encryption after key exchange), integrity (AEAD/HMAC), and server authentication via X.509 digital certificates.`;

export const SAMPLE_CN_SYLLABUS = `# Computer Networks & Cybersecurity — 5-Unit B.Tech Syllabus

## Unit 1: Physical Layer, Data Link Layer & Framing
- OSI 7-layer vs TCP/IP 4-layer reference models; encapsulation and protocol data units (bits, frames, packets, segments).
- Transmission media, bandwidth, latency, propagation delay vs transmission delay.
- Framing techniques: character count, byte stuffing, bit stuffing.
- Error detection & correction: Parity bits, Checksums, Cyclic Redundancy Check (CRC), Hamming distance.
- Sliding window protocols: Stop-and-Wait ARQ, Go-Back-N ARQ, Selective Repeat ARQ.
- Medium Access Control (MAC): CSMA/CD (Ethernet), CSMA/CA (IEEE 802.11 Wi-Fi) with RTS/CTS to mitigate the hidden terminal problem.

## Unit 2: Network Layer, IP Addressing & Routing
- IPv4 packet structure, TTL (Time to Live) preventing routing loops, fragmentation and MTU.
- Classless Inter-Domain Routing (CIDR), subnetting, VLSM, longest-prefix matching.
- ARP (Address Resolution Protocol) mapping IP to MAC; DHCP (DORA: Discover, Offer, Request, Acknowledge).
- NAT (Network Address Translation) and PAT for private IPv4 conservation.
- Routing algorithms: Distance Vector (Bellman-Ford, RIP, count-to-infinity problem) vs Link State (Dijkstra's shortest path, OSPF).
- Inter-domain routing with BGP (Border Gateway Protocol) using path-vector policies; IPv6 128-bit addressing.

## Unit 3: Transport Layer & Congestion Control
- Port numbers, multiplexing, and demultiplexing.
- UDP: connectionless, minimal 8-byte header, low overhead for DNS, VoIP, and streaming.
- TCP: connection-oriented, reliable byte stream, 3-way handshake (SYN, SYN-ACK, ACK), 4-way teardown (FIN/ACK).
- Flow control via receiver advertised window (rwnd) vs Congestion control via congestion window (cwnd).
- TCP Congestion Control phases: Slow Start (exponential growth), Congestion Avoidance (AIMD — Additive Increase Multiplicative Decrease), Fast Retransmit (3 duplicate ACKs), and Fast Recovery.

## Unit 4: Application Layer Protocols
- DNS (Domain Name System): hierarchical namespace, recursive vs iterative queries, resource records (A, AAAA, CNAME, MX, NS).
- HTTP/1.1, HTTP/2 multiplexing, HTTP/3 over QUIC, REST principles, cookies and WebSockets.
- Email protocols: SMTP for sending/relaying mail, IMAP and POP3 for mailbox retrieval.
- File transfer and remote management: FTP/SFTP, SSH (encrypted shell tunneling).

## Unit 5: Network Security & Cryptography
- CIA Triad: Confidentiality, Integrity, Availability.
- Symmetric cryptography (AES, ChaCha20) vs Asymmetric cryptography (RSA, ECC/Diffie-Hellman key exchange).
- Cryptographic hash functions (SHA-256) and Digital Signatures (signed with sender's private key, verified with sender's public key).
- Public Key Infrastructure (PKI), X.509 certificates, and Certificate Authorities (CAs).
- TLS handshake, IPSec (AH/ESP in transport and tunnel modes), Firewalls (stateless packet filter vs stateful inspection), IDS/IPS.
- Common attacks & defenses: DoS/DDoS, MITM (Man-in-the-Middle), ARP spoofing, SQL injection, XSS, and Zero-Trust principles.`;

interface DemoQuestionSeed {
  question: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  topic: string;
  difficulty: Difficulty;
}

const HTTP_BANK: DemoQuestionSeed[] = [
  {
    question: "Which HTTP method is defined as both safe and idempotent for retrieving a resource representation?",
    options: ["POST", "GET", "PATCH", "CONNECT"],
    correct_index: 1,
    explanation: "GET is safe (does not alter server state) and idempotent (repeating it yields the same state).",
    topic: "HTTP Methods",
    difficulty: "Easy",
  },
  {
    question: "What does HTTP statelessness mean for client-server interactions?",
    options: [
      "Servers cannot store databases",
      "Each request is independent without built-in memory of prior requests",
      "TCP connections close after every byte",
      "Responses cannot carry status codes",
    ],
    correct_index: 1,
    explanation: "HTTP does not retain session state between requests unless tokens, cookies, or session IDs are sent.",
    topic: "Request-Response Model",
    difficulty: "Easy",
  },
  {
    question: "Which status code indicates the client IS authenticated but lacks permission to access the resource?",
    options: ["401 Unauthorized", "403 Forbidden", "404 Not Found", "502 Bad Gateway"],
    correct_index: 1,
    explanation: "401 means authentication is missing/invalid; 403 Forbidden means identity is known but access is denied.",
    topic: "HTTP Status Codes",
    difficulty: "Medium",
  },
  {
    question: "Which HTTP method is typically used in CORS preflight requests to inspect allowed communication options?",
    options: ["HEAD", "TRACE", "OPTIONS", "PUT"],
    correct_index: 2,
    explanation: "Browsers send an OPTIONS preflight request to verify allowed methods and headers before cross-origin calls.",
    topic: "HTTP Methods",
    difficulty: "Medium",
  },
  {
    question: "What is the key difference between PUT and PATCH in RESTful HTTP APIs?",
    options: [
      "PUT is encrypted while PATCH is plaintext",
      "PUT replaces the entire resource whereas PATCH applies partial updates",
      "PATCH is always safe whereas PUT is not",
      "PUT can only be used with XML payloads",
    ],
    correct_index: 1,
    explanation: "PUT performs a full replacement at a known URI; PATCH applies partial modifications.",
    topic: "HTTP Methods",
    difficulty: "Easy",
  },
  {
    question: "When a client sends an If-None-Match header matching the server's current ETag, which status code saves bandwidth?",
    options: ["200 OK", "204 No Content", "304 Not Modified", "412 Precondition Failed"],
    correct_index: 2,
    explanation: "304 Not Modified tells the client its cached representation is still valid without resending the body.",
    topic: "Caching & Headers",
    difficulty: "Medium",
  },
  {
    question: "Which Cache-Control directive instructs caches to NEVER store any part of the response?",
    options: ["no-cache", "must-revalidate", "no-store", "max-age=0"],
    correct_index: 2,
    explanation: "no-store prohibits caching completely; no-cache allows storage but requires revalidation before reuse.",
    topic: "Caching & Headers",
    difficulty: "Hard",
  },
  {
    question: "Which HTTP/2 feature resolves application-layer head-of-line blocking by sending multiple requests concurrently over one TCP connection?",
    options: ["Chunked encoding", "Stream multiplexing", "Keep-alive pipelining", "ARP resolution"],
    correct_index: 1,
    explanation: "HTTP/2 uses binary framing and stream multiplexing to interleave requests/responses on one TCP connection.",
    topic: "HTTP Versions",
    difficulty: "Medium",
  },
  {
    question: "Why does HTTP/3 use QUIC over UDP instead of TCP?",
    options: [
      "To eliminate TCP-level head-of-line blocking and speed up handshakes",
      "Because UDP guarantees ordered packet delivery natively",
      "To avoid needing TLS certificates",
      "To double the HTTP header size",
    ],
    correct_index: 0,
    explanation: "QUIC handles independent streams over UDP so packet loss on one stream does not stall other streams.",
    topic: "HTTP Versions",
    difficulty: "Hard",
  },
  {
    question: "Which status code should a gateway or reverse proxy return when it receives an invalid response from an upstream server?",
    options: ["500 Internal Server Error", "502 Bad Gateway", "429 Too Many Requests", "301 Moved Permanently"],
    correct_index: 1,
    explanation: "502 Bad Gateway indicates a proxy/gateway received an invalid or malformed response from an upstream server.",
    topic: "HTTP Status Codes",
    difficulty: "Medium",
  },
  {
    question: "Which pair of headers controls content negotiation for request payload format and expected response format?",
    options: [
      "Host and User-Agent",
      "Content-Type and Accept",
      "ETag and Last-Modified",
      "Origin and Referer",
    ],
    correct_index: 1,
    explanation: "Content-Type declares the media type of the sent body; Accept tells the server what response media types the client prefers.",
    topic: "Caching & Headers",
    difficulty: "Easy",
  },
  {
    question: "What security guarantees does HTTPS (HTTP over TLS) provide?",
    options: [
      "Only compression and faster DNS lookup",
      "Confidentiality, data integrity, and server authentication",
      "Automatic SQL injection prevention",
      "Guaranteed zero server downtime",
    ],
    correct_index: 1,
    explanation: "TLS provides symmetric encryption (confidentiality), AEAD/HMAC (integrity), and X.509 certificate verification (authentication).",
    topic: "HTTPS & TLS",
    difficulty: "Easy",
  },
  {
    question: "How does HEAD differ from GET in an HTTP response?",
    options: [
      "HEAD creates a new resource",
      "HEAD returns headers and status code without a response body",
      "HEAD bypasses TLS encryption",
      "HEAD only works on 4xx errors",
    ],
    correct_index: 1,
    explanation: "HEAD behaves like GET for metadata inspection while omitting the message body.",
    topic: "HTTP Methods",
    difficulty: "Easy",
  },
  {
    question: "Which status code is returned when a REST API successfully creates a new resource?",
    options: ["200 OK", "201 Created", "202 Accepted", "204 No Content"],
    correct_index: 1,
    explanation: "201 Created specifically signals that the request succeeded and led to creation of one or more new resources.",
    topic: "HTTP Status Codes",
    difficulty: "Easy",
  },
  {
    question: "Why is POST considered neither safe nor idempotent?",
    options: [
      "It always returns 500 errors",
      "Repeating a POST request can modify state and create multiple distinct resources",
      "It cannot send JSON bodies",
      "It omits the request URL",
    ],
    correct_index: 1,
    explanation: "Submitting the same POST multiple times can trigger side effects repeatedly, such as creating duplicate orders.",
    topic: "HTTP Methods",
    difficulty: "Medium",
  },
  {
    question: "What compression mechanism did HTTP/2 introduce to reduce redundant header overhead?",
    options: ["GZIP-only framing", "HPACK", "Brotli-TCP", "Base64"],
    correct_index: 1,
    explanation: "HTTP/2 uses HPACK header compression with static and dynamic tables to shrink header overhead.",
    topic: "HTTP Versions",
    difficulty: "Hard",
  },
  {
    question: "Which status code signals that the client has exceeded an API rate limit?",
    options: ["403 Forbidden", "408 Request Timeout", "429 Too Many Requests", "503 Service Unavailable"],
    correct_index: 2,
    explanation: "429 Too Many Requests indicates the user sent too many requests in a given amount of time.",
    topic: "HTTP Status Codes",
    difficulty: "Easy",
  },
  {
    question: "In HTTP/1.1, what was the primary limitation of HTTP pipelining?",
    options: [
      "Responses still had to return in order, causing head-of-line blocking",
      "It required UDP sockets",
      "It disabled cookies",
      "It forced TLS 1.3",
    ],
    correct_index: 0,
    explanation: "HTTP/1.1 pipelining required FIFO response ordering, so one slow response stalled everything behind it.",
    topic: "HTTP Versions",
    difficulty: "Hard",
  },
  {
    question: "What happens if an HTTP client receives a 301 Moved Permanently response?",
    options: [
      "The request failed permanently and cannot be retried",
      "The resource has permanently moved to the URL in the Location header",
      "The cached version should be deleted immediately",
      "The server is overloaded",
    ],
    correct_index: 1,
    explanation: "301 instructs clients and search engines to update future requests to the URI in the Location header.",
    topic: "HTTP Status Codes",
    difficulty: "Medium",
  },
  {
    question: "Which statement about DELETE idempotency is accurate?",
    options: [
      "DELETE is non-idempotent because the second call might return 404",
      "DELETE is idempotent because the resulting server state (resource absent) remains the same",
      "DELETE is safe because it never modifies server state",
      "DELETE only works once per TCP session",
    ],
    correct_index: 1,
    explanation: "Idempotency refers to the resulting server state, not the HTTP status code returned on retries.",
    topic: "HTTP Methods",
    difficulty: "Hard",
  },
];

const CN_SYLLABUS_BANK: DemoQuestionSeed[] = [
  {
    question: "Which mechanism does IEEE 802.11 Wi-Fi use with RTS/CTS to mitigate the hidden terminal problem?",
    options: ["CSMA/CD", "CSMA/CA", "Token Ring", "Bit stuffing"],
    correct_index: 1,
    explanation: "Wi-Fi uses CSMA/CA (Collision Avoidance) with optional RTS/CTS control frames to reserve the wireless medium.",
    topic: "Unit 1: Data Link & MAC",
    difficulty: "Medium",
  },
  {
    question: "In Selective Repeat ARQ compared to Go-Back-N ARQ, what happens when a single frame is lost?",
    options: [
      "All frames after the lost frame are retransmitted",
      "Only the specific lost/damaged frame is retransmitted",
      "The sender halts until the receiver resets TCP",
      "No acknowledgments are used",
    ],
    correct_index: 1,
    explanation: "Selective Repeat buffers out-of-order valid frames at the receiver and only retransmits the missing frame.",
    topic: "Unit 1: Data Link & MAC",
    difficulty: "Medium",
  },
  {
    question: "Which error detection technique treats a frame as a binary polynomial and divides it by a generator polynomial?",
    options: ["Simple parity", "Cyclic Redundancy Check (CRC)", "Checksum", "Byte stuffing"],
    correct_index: 1,
    explanation: "CRC uses modulo-2 polynomial division to detect burst errors reliably at the Data Link Layer.",
    topic: "Unit 1: Data Link & MAC",
    difficulty: "Easy",
  },
  {
    question: "What is the purpose of bit stuffing in Data Link Layer framing?",
    options: [
      "To encrypt frame payloads",
      "To prevent payload data from mimicking the frame delimiter flag sequence",
      "To double physical bandwidth",
      "To assign MAC addresses",
    ],
    correct_index: 1,
    explanation: "Bit stuffing inserts an extra 0 after five consecutive 1s so payload bits are not mistaken for the 01111110 flag.",
    topic: "Unit 1: Data Link & MAC",
    difficulty: "Hard",
  },
  {
    question: "Which protocol maps a known IPv4 address to its corresponding link-layer MAC address on a LAN?",
    options: ["DHCP", "ARP", "OSPF", "BGP"],
    correct_index: 1,
    explanation: "Address Resolution Protocol (ARP) broadcasts a request on the local subnet to discover the MAC address for an IP.",
    topic: "Unit 2: Network Layer & Routing",
    difficulty: "Easy",
  },
  {
    question: "What is the correct 4-step DHCP address assignment sequence?",
    options: [
      "Discover → Offer → Request → Acknowledge",
      "SYN → SYN-ACK → ACK → FIN",
      "Request → Offer → Discover → Commit",
      "Query → Resolve → Bind → Lease",
    ],
    correct_index: 0,
    explanation: "DHCP follows DORA: Discover (client), Offer (server), Request (client), Acknowledge (server).",
    topic: "Unit 2: Network Layer & Routing",
    difficulty: "Easy",
  },
  {
    question: "Which routing protocol family suffers from the count-to-infinity problem and uses the Bellman-Ford algorithm?",
    options: [
      "Link State routing (OSPF)",
      "Distance Vector routing (RIP)",
      "Path Vector routing (BGP)",
      "Static ARP routing",
    ],
    correct_index: 1,
    explanation: "Distance Vector protocols like RIP exchange neighbor distance tables via Bellman-Ford and can suffer count-to-infinity loops.",
    topic: "Unit 2: Network Layer & Routing",
    difficulty: "Medium",
  },
  {
    question: "How do routers choose among multiple overlapping CIDR routes in a forwarding table?",
    options: [
      "Shortest prefix match",
      "Longest prefix match",
      "Lowest IP address",
      "Random round-robin",
    ],
    correct_index: 1,
    explanation: "Routers always select the most specific route, which has the longest matching network prefix.",
    topic: "Unit 2: Network Layer & Routing",
    difficulty: "Hard",
  },
  {
    question: "Which field in an IPv4 packet prevents packets from circulating endlessly in routing loops?",
    options: ["Protocol", "Header Checksum", "TTL (Time to Live)", "Type of Service"],
    correct_index: 2,
    explanation: "Each router decrements TTL by 1 and drops the packet (sending ICMP Time Exceeded) when TTL reaches 0.",
    topic: "Unit 2: Network Layer & Routing",
    difficulty: "Easy",
  },
  {
    question: "Which sequence represents a standard TCP connection establishment?",
    options: [
      "SYN → SYN-ACK → ACK",
      "ACK → SYN → FIN",
      "FIN → ACK → RST",
      "DISCOVER → OFFER → ACK",
    ],
    correct_index: 0,
    explanation: "TCP establishes a reliable full-duplex connection using the 3-way handshake: SYN, SYN-ACK, ACK.",
    topic: "Unit 3: Transport & Congestion",
    difficulty: "Easy",
  },
  {
    question: "During TCP Congestion Control, how does the congestion window (cwnd) grow during Slow Start?",
    options: [
      "Linearly by 1 MSS per RTT",
      "Exponentially (doubling every RTT until ssthresh)",
      "It remains fixed at rwnd",
      "It halves every ACK",
    ],
    correct_index: 1,
    explanation: "In Slow Start, cwnd increases by 1 MSS per ACK received, resulting in exponential growth each round-trip time.",
    topic: "Unit 3: Transport & Congestion",
    difficulty: "Medium",
  },
  {
    question: "What triggers TCP Fast Retransmit before the retransmission timer expires?",
    options: [
      "Receiving 3 duplicate ACKs",
      "Receiving 1 FIN packet",
      "TTL reaching 1",
      "A DNS timeout",
    ],
    correct_index: 0,
    explanation: "Receiving 3 duplicate ACKs signals that a segment was likely lost while subsequent segments arrived.",
    topic: "Unit 3: Transport & Congestion",
    difficulty: "Medium",
  },
  {
    question: "What distinguishes TCP flow control from TCP congestion control?",
    options: [
      "Flow control protects the receiver's buffer (rwnd); congestion control protects the network (cwnd)",
      "Flow control uses UDP; congestion control uses IP",
      "Congestion control is configured manually via DNS",
      "There is no difference between rwnd and cwnd",
    ],
    correct_index: 0,
    explanation: "TCP sends at min(rwnd, cwnd), where rwnd prevents overwhelming the receiver and cwnd prevents overloading network links.",
    topic: "Unit 3: Transport & Congestion",
    difficulty: "Hard",
  },
  {
    question: "Which DNS record type maps a domain name to an IPv6 address?",
    options: ["A", "AAAA", "CNAME", "MX"],
    correct_index: 1,
    explanation: "A maps to IPv4 (32-bit), whereas AAAA maps to IPv6 (128-bit); MX points to mail exchangers and CNAME defines aliases.",
    topic: "Unit 4: Application Layer",
    difficulty: "Easy",
  },
  {
    question: "Which protocol is specifically used to relay outgoing email between mail servers?",
    options: ["IMAP", "POP3", "SMTP", "SNMP"],
    correct_index: 2,
    explanation: "SMTP pushes and relays outgoing email; IMAP and POP3 retrieve mail from a mailbox server.",
    topic: "Unit 4: Application Layer",
    difficulty: "Easy",
  },
  {
    question: "In DNS resolution, what is the key difference between a recursive query and an iterative query?",
    options: [
      "In a recursive query, the queried resolver returns the final answer; in an iterative query, servers return referrals to the next best server",
      "Iterative queries are encrypted with RSA while recursive ones are not",
      "Recursive queries only resolve CNAME records",
      "Iterative queries bypass root servers",
    ],
    correct_index: 0,
    explanation: "Stub clients ask local resolvers recursively; the resolver then performs iterative queries across root, TLD, and authoritative servers.",
    topic: "Unit 4: Application Layer",
    difficulty: "Hard",
  },
  {
    question: "How does a sender create a valid digital signature so any recipient can verify authenticity and integrity?",
    options: [
      "Encrypt the message hash with the sender's private key",
      "Encrypt the message hash with the recipient's private key",
      "Hash the message using AES-256",
      "Send the plaintext password inside the header",
    ],
    correct_index: 0,
    explanation: "Signing hashes the message (e.g. SHA-256) and signs it with the sender's private key; anyone verifies with the sender's public key.",
    topic: "Unit 5: Security & Cryptography",
    difficulty: "Medium",
  },
  {
    question: "Which security triad principle ensures data cannot be read by unauthorized parties?",
    options: ["Availability", "Integrity", "Confidentiality", "Non-repudiation"],
    correct_index: 2,
    explanation: "Confidentiality protects data from unauthorized disclosure; Integrity guards against tampering; Availability ensures uptime.",
    topic: "Unit 5: Security & Cryptography",
    difficulty: "Easy",
  },
  {
    question: "Why does TLS use asymmetric cryptography during the handshake and symmetric cryptography for bulk data?",
    options: [
      "Asymmetric crypto enables secure key exchange without a pre-shared secret, while symmetric crypto (e.g. AES) is far faster for bulk traffic",
      "Symmetric crypto cannot encrypt HTTP headers",
      "Asymmetric crypto does not use prime numbers or curves",
      "TLS forbids symmetric keys",
    ],
    correct_index: 0,
    explanation: "Hybrid encryption combines asymmetric authentication/key exchange with high-throughput symmetric encryption.",
    topic: "Unit 5: Security & Cryptography",
    difficulty: "Medium",
  },
  {
    question: "What distinguishes a stateful firewall from a stateless packet filter?",
    options: [
      "Stateful firewalls track active connection state tables rather than inspecting each packet in isolation",
      "Stateless filters decrypt all TLS sessions automatically",
      "Stateful firewalls operate only at the Physical Layer",
      "Stateless filters block all TCP traffic by default",
    ],
    correct_index: 0,
    explanation: "Stateful inspection tracks TCP/UDP session states so legitimate return traffic can be verified against active flows.",
    topic: "Unit 5: Security & Cryptography",
    difficulty: "Hard",
  },
];

export function generateDemoQuiz(params: {
  notes: string;
  count: number;
  difficulty: Difficulty;
  focusTopic?: string;
  selectedUnit?: string;
  sourceFiles: string[];
}): QuizSession {
  const lowerNotes = params.notes.toLowerCase();
  const isHttp =
    lowerNotes.includes("http") &&
    lowerNotes.includes("status code") &&
    !lowerNotes.includes("csma");

  const bank = isHttp ? HTTP_BANK : CN_SYLLABUS_BANK;
  const focus = [params.selectedUnit, params.focusTopic]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  // Prioritize matching unit/focus topic and matching difficulty, then fill up to exact count
  const scored = bank.map((seed, idx) => {
    let score = 0;
    if (seed.difficulty === params.difficulty) score += 4;
    if (focus) {
      const words = focus.split(/[\s,:-]+/).filter((w) => w.length >= 2);
      const hay = `${seed.topic} ${seed.question}`.toLowerCase();
      for (const w of words) {
        if (hay.includes(w)) score += 6;
      }
    }
    return { seed, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);

  const selected = scored.slice(0, Math.min(params.count, scored.length));
  const questions: QuizQuestion[] = selected.map(({ seed }, idx) => ({
    id: createId(`demo_q${idx + 1}`),
    question: seed.question,
    options: seed.options,
    correct_index: seed.correct_index,
    explanation: seed.explanation,
    topic: seed.topic,
  }));

  const defaultTopic = isHttp
    ? "HTTP Fundamentals (Demo)"
    : params.selectedUnit || params.focusTopic || "Computer Networks & Cybersecurity (Demo)";

  return {
    id: createId("demo_quiz"),
    title: defaultTopic,
    topic: defaultTopic,
    sourceFiles:
      params.sourceFiles.length > 0
        ? params.sourceFiles
        : [isHttp ? "http-fundamentals-sample.md" : "computer-networks-syllabus.md"],
    difficulty: params.difficulty,
    mode: "demo",
    createdAt: new Date().toISOString(),
    questions,
  };
}
