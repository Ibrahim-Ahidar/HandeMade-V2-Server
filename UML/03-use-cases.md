# HandeMade — Use Case Diagram

> Editable model: [`03-use-cases.mdj`](./03-use-cases.mdj) (StarUML)

**Working Diagrams in StarUML:** Guest Use Cases (default) · Buyer Use Cases · Seller Use Cases · Admin Use Cases · Use Cases Overview (4-quadrant)

---

## Use case overview

```mermaid
flowchart TB
    subgraph actors [Actors]
        Guest((Guest))
        Buyer((Buyer))
        Seller((Seller))
        Admin((Admin))
        Google((Google OAuth))
        SMTP((SMTP))
        Cloudinary((Cloudinary))
        Stripe((Stripe B5))
    end

    subgraph guest_uc [Guest use cases]
        UC1[View marketing home]
        UC2[Read About / Contact]
        UC2b[Submit contact form]
        UC3[Sign up email OTP]
        UC3b[Verify signup code]
        UC4[Log in]
        UC5[Reset password OTP flow]
    end

    subgraph buyer_uc [Buyer use cases]
        UC6[Browse products]
        UC7[Filter / search products]
        UC8[View product detail]
        UC9[Manage cart]
        UC10[Checkout - planned]
        UC11[Write review - planned]
        UC12[Favorite product - planned]
        UC13[View profile]
    end

    subgraph seller_uc [Seller use cases]
        UC14[Become seller]
        UC15[List product wizard]
        UC16[Upload images]
        UC17[Edit / archive product]
        UC18[View seller dashboard]
        UC19[View orders - stub]
        UC20[Update order status - planned]
    end

    subgraph admin_uc [Admin]
        UC21[View platform stats]
        UC22[List / search users]
        UC23[Ban / unban users]
        UC24[Moderate products]
        UC25[Delete user + listings]
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC2b
    Guest --> UC3
    Guest --> UC3b
    Guest --> UC4
    Guest --> UC5

    Buyer --> UC6
    Buyer --> UC7
    Buyer --> UC8
    Buyer --> UC9
    Buyer --> UC10
    Buyer --> UC11
    Buyer --> UC12
    Buyer --> UC13

    Seller --> UC14
    Seller --> UC15
    Seller --> UC16
    Seller --> UC17
    Seller --> UC18
    Seller --> UC19
    Seller --> UC20

    Admin --> UC21
    Admin --> UC22
    Admin --> UC23
    Admin --> UC24
    Admin --> UC25

    UC3 --> SMTP
    UC3b --> SMTP
    UC4 --> Google
    UC5 --> SMTP
    UC2b --> SMTP
    UC16 --> Cloudinary
    UC10 --> Stripe
```

**Legend:** Dashed-border use cases are planned (not yet implemented).

---

## Actor capabilities

| Role | Description |
|------|-------------|
| **Guest** | Unauthenticated visitor — marketing pages + auth only |
| **Buyer** | Authenticated user — browse, cart, checkout (planned) |
| **Seller** | Buyer + list/manage products, seller dashboard |
| **Admin** | Platform moderation — stats, user/product management via `/admin/*` |

A user becomes a **seller** when they:
1. Call `POST /users/become-seller`, **or**
2. List their first product (auto-promote `isSeller: true`)

---

## Use case detail

### Guest

| ID | Use case | Route / API | Status |
|----|----------|-------------|--------|
| UC1 | View marketing home | `/`, `/Home` | Done |
| UC2 | Read About / Contact | `/about`, `/contact` | Done |
| UC2b | Submit contact form | `/contact` → `POST /contact` | Done (SMTP) |
| UC3 | Sign up (email) | `/signup` → `POST /signup` | Done (sends OTP) |
| UC3b | Verify signup code | `/signup/verify` → `POST /auth/verify-signup-code` | Done |
| UC3 | Sign up (Google) | `/signup` → `POST /googleSignup` | Done |
| UC4 | Log in | `/login` → `POST /login` | Done |
| UC5 | Reset password | forgot → verify → reset flow | Done |

### Buyer (authenticated)

| ID | Use case | Route / API | Status |
|----|----------|-------------|--------|
| UC6 | Browse products | `/products` → `GET /products` | Done |
| UC7 | Filter / search | URL params via `useProductFilters` | Done |
| UC8 | Product detail | `/product/:id` → `GET /products/:id` | Done |
| UC9 | Manage cart | `/cart` — `CartContext` + localStorage | Done |
| UC10 | Checkout | `/cart` modal | Planned B3/B5 |
| UC11 | Write review | product detail | Planned B4 |
| UC12 | Favorite product | — | Planned B4 |
| UC13 | View profile | `/profile` → `GET /users/me` | Done |

### Seller

| ID | Use case | Route / API | Status |
|----|----------|-------------|--------|
| UC14 | Become seller | `POST /users/become-seller` or first listing | Done |
| UC15 | List product | `/sell` → `POST /products` | Done |
| UC16 | Upload images | multipart → Cloudinary / base64 | Done |
| UC17 | Edit / archive | `PUT/PATCH/DELETE /products/:id` | Done |
| UC18 | Seller dashboard | `/seller` → `GET /seller/stats` | Partial (orders = 0) |
| UC19 | View orders | `GET /seller/orders` | Stub (empty array) |
| UC20 | Update order status | `PATCH /seller/orders/:id/status` | Planned B3 (501) |

### Admin

| ID | Use case | Route / API | Status |
|----|----------|-------------|--------|
| UC21 | View platform stats | `GET /admin/stats` | Done |
| UC22 | List / search users | `GET /admin/users` | Done |
| UC23 | Ban / unban users | `PATCH /admin/users/:id` (`isBanned`) | Done |
| UC24 | Moderate products | `PATCH/DELETE /admin/products/:id` | Done |
| UC25 | Delete user + listings | `DELETE /admin/users/:id` | Done |

**Auth:** All `/admin/*` routes require `verifyJWT` + `requireAdmin`.

---

## Route access matrix

| Path | Guest | Authenticated |
|------|-------|---------------|
| `/`, `/Home` | Marketing home | Redirect → `/products` |
| `/about`, `/contact` | Public | Public |
| `/login`, `/signup`, password reset | Public | Redirect → `/products` |
| `/products`, `/product/:id`, `/cart`, `/sell`, `/seller`, `/profile` | → `/login` | Allowed |

---

## Navigation shells

```mermaid
flowchart LR
    subgraph guest_shell [Guest shell]
        GH[Home]
        GA[About]
        GC[Contact]
        GL[Login / Signup]
    end

    subgraph app_shell [App shell - auth required]
        AP[Products]
        AS[Sell]
        AD[Dashboard]
        AC[Cart]
        APR[Profile]
    end

    Guest --> guest_shell
    Auth[Authenticated user] --> app_shell
```

**Config:** `client/src/config/navigation.js`

- Guest nav: Home, About, Contact
- App nav: Products, Sell, Dashboard
- Command palette: guest actions vs app actions (auth-only marketplace)

---

## Command palette actions

| Guest (⌘K) | Authenticated (⌘K) |
|------------|-------------------|
| Go to Home | Browse Products |
| About HandeMade | Sell a Product |
| Contact Us | Seller Dashboard |
| Log in | Go to Cart |
| Sign up | Your Profile |
| Toggle theme | Toggle theme / Logout |

**Source:** `client/src/components/layout/CommandPalette.jsx`
