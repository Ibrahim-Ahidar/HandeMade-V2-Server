# HandeMade — Pipeline Diagrams

> Editable model: [`02-pipeline.mdj`](./02-pipeline.mdj) (StarUML)

**Working Diagrams in StarUML:** HTTP Request Pipeline · Auth Token Pipeline · Signup Verification Pipeline · Contact Form Pipeline · Product Create Pipeline · Buyer Journey Pipeline · Dev Workflow Pipeline

---

## 1. HTTP request pipeline (server)

Every API request flows through this middleware stack:

```mermaid
flowchart TD
    A[HTTP Request] --> B[Helmet headers]
    B --> C[CORS whitelist]
    C --> D[General rate limit 300/15min]
    D --> E[Cookie parser]
    E --> F[JSON body 16kb limit]
    F --> G[Mongo sanitize]
    G --> H{Route-specific limiter?}
    H -->|/login /signup| I[authLimiter 10/15min]
    H -->|/refresh| J[refreshLimiter 30/15min]
    H -->|/auth/*| K[passwordResetLimiter 5/hr]
    H -->|/contact| L2[contactLimiter 5/hr]
    H -->|POST/PUT products| L[writeLimiter 60/15min]
    H -->|other| M[Route handler]
    I --> M
    J --> M
    K --> M
    L2 --> M
    L --> M
    M --> N{Auth chain}
    N -->|public| O[optionalAuth or none]
    N -->|protected| P[verifyJWT]
    N -->|seller| Q[requireSeller]
    N -->|owner| R[requireProductOwner]
    N -->|admin| S[requireAdmin]
    O --> T[Controller]
    P --> T
    Q --> T
    R --> T
    S --> T
    T --> U[(MongoDB)]
    T --> V[Cloudinary / SMTP]
    T --> W[JSON Response]
    W --> X{Error?}
    X -->|yes| Y[errorHandler]
    X -->|404| Z[notFoundHandler]
```

**Source:** `server/server.js`, `server/config/security.js`

---

## 2. Auth token lifecycle

```mermaid
sequenceDiagram
    participant U as User
    participant C as Client
    participant A as AuthProvider
    participant X as axios interceptors
    participant S as Express API
    participant DB as MongoDB

    U->>C: Login / Signup / Google OAuth
    C->>S: POST /signup (email)
    S->>DB: Store SignupVerification + send OTP
    S-->>C: Verification code sent
    C->>S: POST /auth/verify-signup-code
    S->>DB: Create User, delete verification record
    S-->>C: accessToken + httpOnly jwt cookie (7d)

    alt Direct login (existing user)
        C->>S: POST /login or /googleLogin
        S->>DB: Verify user, hash + store refreshToken
        S-->>C: accessToken + httpOnly jwt cookie (7d)
    end
    C->>A: setAuthenticated(token)

    loop Every API call
        C->>X: Request with Bearer token
        X->>S: Authorization header
    end

    alt 401 on protected route
        X->>S: GET /refresh (cookie)
        S->>DB: Match hashed refreshToken
        S-->>X: New accessToken (rotated refresh)
        X->>S: Retry original request
    end

    loop Proactive refresh every 13min
        A->>S: GET /refresh
        S-->>A: New accessToken
    end

    U->>C: Logout
    C->>S: POST /logout
    S->>DB: Clear refreshToken
    S-->>C: Clear cookie
```

**Key files:**
- `server/utils/authTokens.js` — 15m access / 7d refresh, SHA-256 hash
- `server/models/signupVerification.js` — pending signup OTP (10 min expiry)
- `server/controllers/signupController.js` — POST /signup sends OTP
- `server/controllers/verifySignupCodeController.js` — POST /auth/verify-signup-code
- `client/src/api/axios.js` — Bearer injection + 401 retry
- `client/src/providers/AuthProvider.jsx` — proactive refresh at 13min

---

## 3. Signup email verification pipeline

```mermaid
flowchart TD
    A[POST /signup] --> B[Validate username/password/email]
    B --> C{Duplicate user?}
    C -->|yes| D[409 Conflict]
    C -->|no| E[Hash password + generate 6-digit OTP]
    E --> F[Upsert SignupVerification record]
    F --> G[SMTP: verification email]
    G --> H[200 Verification code sent]

    I[POST /auth/verify-signup-code] --> J{Valid 6-digit code?}
    J -->|no| K[400 Invalid / increment attempts]
    J -->|expired| L[400 Code expired]
    J -->|max attempts| M[400 Too many attempts]
    J -->|yes| N[Create User from pending record]
    N --> O[Delete SignupVerification]
    O --> P[Issue access + refresh tokens]
    P --> Q[201 Created + auth cookie]
```

**Source:** `server/controllers/signupController.js`, `server/controllers/verifySignupCodeController.js`

---

## 4. Contact form pipeline

```mermaid
flowchart LR
    A[Contact page /contact] --> B[POST /contact]
    B --> C[contactLimiter 5/hr]
    C --> D[Validate name/email/subject/message]
    D --> E{SMTP configured?}
    E -->|no| F[503 Unavailable]
    E -->|yes| G[sendEmail to CONTACT_TO]
    G --> H[200 Message sent]
```

**Note:** Messages are emailed only — not persisted to MongoDB yet.

**Source:** `server/controllers/contactController.js`, `server/routes/contactRouter.js`

---

## 5. Product create pipeline (seller)

```mermaid
flowchart LR
    A[Sell wizard /sell] --> B[FormData multipart]
    B --> C[POST /products]
    C --> D[verifyJWT]
    D --> E[writeLimiter]
    E --> F[multer memory 5 images max 5MB]
    F --> G{Cloudinary configured?}
    G -->|yes| H[Upload to handmade/products/sellerId/]
    G -->|no| I[Base64 data-URL fallback]
    H --> J[createProduct controller]
    I --> J
    J --> K{First listing?}
    K -->|yes| L[Auto-promote isSeller=true]
    K -->|no| M[Save Product]
    L --> M
    M --> N[productMapper to client shape]
    N --> O[201 Created]
```

**Source:** `server/config/cloudinary.js`, `server/controllers/productController.js`, `client/src/pages/sell.jsx`

---

## 6. Buyer journey (current vs planned)

```mermaid
flowchart TD
    subgraph current [Implemented today]
        G1[Guest: Home / About / Contact] --> G2[Signup / Login]
        G2 --> B1[Browse /products]
        B1 --> B2[Product detail]
        B2 --> B3[Add to cart localStorage]
        B3 --> B4[Cart page]
        B4 --> B5[Checkout modal - coming soon]
    end

    subgraph planned [B3 + B5]
        B5 --> P1[POST /orders validate stock + prices]
        P1 --> P2{Payment}
        P2 -->|B3 dev| P3[POST /orders/:id/confirm]
        P2 -->|B5| P4[Stripe Checkout session]
        P4 --> P5[Webhook checkout.session.completed]
        P3 --> P6[Atomic stock decrement]
        P5 --> P6
        P6 --> P7[Order confirmed]
    end
```

**Cart key:** `handemade-cart` in `localStorage` — no server cart API.

**Checkout invariants (B3+):**
1. Never trust client-sent prices or totals
2. Stock decrements only on payment confirmation
3. Atomic updates: `findOneAndUpdate({ stock: { $gte: qty } }, { $inc: { stock: -qty } })`
4. Order items snapshot name, price, image, seller at purchase time

---

## 7. Dev workflow pipeline

```mermaid
flowchart LR
    A[Developer] --> B[MongoDB local]
    A --> C[server/.env]
    A --> D[client/.env VITE_API_URL]

    B --> E[npm run seed]
    E --> F[20 products + 4 test users]

    C --> G[cd server && npm run dev :5000]
    D --> H[cd client && npm run dev :5173]

    G --> I[API]
    H --> J[React SPA]
    J -->|Bearer + cookies| I

    A --> K[npm run lint]
    A --> L[npm run build]
```

**Note:** No CI/CD pipeline in repo yet — local dev only.

---

## 8. System architecture (high-level)

```mermaid
flowchart TB
  subgraph client [Client - React 19]
    Pages[Pages]
    ApiModules[api modules]
    CartCtx[CartContext localStorage]
    AuthProv[AuthProvider]
  end

  subgraph server [Server - Express 5]
    Routes[routes/]
    Middleware[middlewares/]
    Controllers[controllers/]
    Mappers[utils mappers]
  end

  subgraph data [Data Layer]
    MongoDB[(MongoDB)]
  end

  subgraph external [External Services]
    Cloudinary[Cloudinary images]
    SMTP[SMTP email signup OTP reset contact]
    Stripe[Stripe B5]
  end

  Pages --> ApiModules
  ApiModules -->|Bearer + cookies| Routes
  CartCtx -->|POST /orders B3| Routes
  Routes --> Middleware --> Controllers --> MongoDB
  Controllers --> Cloudinary
  Controllers --> SMTP
  Controllers --> Stripe
```
