# HandeMade — Class Diagrams

> Editable model: [`01-class-diagram.mdj`](./01-class-diagram.mdj) (StarUML)

---

## 1. Domain models (implemented + planned)

```mermaid
classDiagram
    direction TB

    class User {
        +ObjectId _id
        +String username
        +String email
        +String password
        +String profilePicture
        +String role
        +Boolean isSeller
        +Boolean isBanned
        +Shop shop
        +String refreshToken
        +String previousRefreshToken
        +Date previousRefreshTokenAt
        +ObjectId[] favorites
        +Date createdAt
        +Date updatedAt
    }

    class Shop {
        +String name
        +String bio
        +String location
    }

    class Product {
        +ObjectId _id
        +ObjectId seller
        +String name
        +String slug
        +Number price
        +Number originalPrice
        +String category
        +String description
        +String longDescription
        +String[] images
        +Number stock
        +String[] tags
        +String dimensions
        +String materials
        +Boolean featured
        +String status
        +Number rating
        +Number reviewCount
        +Number soldCount
        +Date createdAt
        +Date updatedAt
    }

    class PasswordReset {
        +ObjectId userId
        +String otpHash
        +Date expiresAt
        +Number attempts
        +String resetToken
    }

    class SignupVerification {
        +String email
        +String username
        +String passwordHash
        +String otpHash
        +Date expiresAt
        +Number attempts
        +String signupToken
    }

    class Order {
        <<planned B3>>
        +ObjectId buyer
        +OrderItem[] items
        +Number subtotal
        +Number shipping
        +Number total
        +ShippingAddress shippingAddress
        +String status
        +String paymentStatus
        +String stripeSessionId
    }

    class OrderItem {
        <<planned B3>>
        +ObjectId product
        +ObjectId seller
        +String name
        +Number price
        +Number quantity
        +String image
    }

    class Review {
        <<planned B4>>
        +ObjectId product
        +ObjectId user
        +Number rating
        +String comment
    }

    class ContactMessage {
        <<planned B4 inbox>>
        +String name
        +String email
        +String subject
        +String message
        +String status
    }

    User "1" --> "0..1" Shop : embeds
    User "1" --> "0..*" Product : sells
    User "1" --> "0..*" Order : buys
    User "1" --> "0..*" Review : writes
    User "0..*" --> "0..*" Product : favorites
    Product "1" --> "0..*" Review : has
    Order "1" --> "1..*" OrderItem : contains
    OrderItem "0..*" --> "1" Product : snapshots
    User "1" --> "0..*" PasswordReset : recovery
    SignupVerification "1" --> "0..1" User : creates on verify
```

### Enums & constraints

**Product categories:** `jewelry`, `pottery`, `textiles`, `woodwork`, `paintings`, `leather`, `candles-soaps`, `glass-art`, `mixed-materials`

**Product status:** `draft` | `active` | `sold_out` | `archived`

**User role:** `user` | `admin`

**Source files:** `server/models/user.js`, `server/models/product.js`, `server/models/passwordReset.js`, `server/models/signupVerification.js`

> **Contact form:** `POST /contact` sends email via SMTP only — no `ContactMessage` collection yet.

> **StarUML:** Open [`01-class-diagram.mdj`](./01-class-diagram.mdj) — diagrams **Domain**, **BackendLayers**, **Frontend**, **Overall Architecture** are under Working Diagrams.

---

## 2. Backend layers

```mermaid
classDiagram
    direction LR

    class ExpressApp {
        +server.js
        +mountRoutes()
        +globalMiddleware()
    }

    class Routes {
        +signupRouter
        +signupVerificationRouter
        +loginRouter
        +productsRouter
        +usersRouter
        +sellerRouter
        +adminRouter
        +contactRouter
        +refreshTokenRouter
        +passwordResetRouter
        +logoutRouter
    }

    class Middleware {
        +helmetMiddleware
        +cors
        +generalLimiter
        +mongoSanitize
        +optionalAuth
        +verifyJWT
        +requireSeller
        +requireProductOwner
        +requireAdmin
        +validateObjectId
        +errorHandler
    }

    class Controllers {
        +loginController
        +signupController
        +verifySignupCodeController
        +productController
        +userController
        +sellerController
        +adminController
        +contactController
        +refreshTokenController
        +forgotPasswordController
        +logoutController
    }

    class Utils {
        +authTokens
        +productMapper
        +userMapper
        +validators
        +apiResponse
        +sendEmail
    }

    class Config {
        +db.js
        +cors.js
        +cloudinary.js
        +security.js
    }

    class Models {
        +User
        +Product
        +PasswordReset
        +SignupVerification
    }

    ExpressApp --> Routes
    Routes --> Middleware
    Middleware --> Controllers
    Controllers --> Models
    Controllers --> Utils
    Controllers --> Config
```

**Entry:** `server/server.js`

---

## 3. Frontend architecture

```mermaid
classDiagram
    direction TB

    class App {
        +Routes
        +Providers stack
    }

    class AuthProvider {
        +status
        +accessToken
        +setAuthenticated()
        +logout()
    }

    class CartProvider {
        +cart[]
        +addToCart()
        +removeFromCart()
        +updateQuantity()
        +clearCart()
    }

    class ThemeProvider {
        +theme
        +setTheme()
    }

    class RecoveryProvider {
        +email
        +resetToken
    }

    class AppShell {
        +Navbar
        +Footer
        +CommandPalette
        +Outlet
    }

    class RouteGuards {
        +RequireAuth
        +RedirectIfAuth
        +RequireEmail
        +RequireResetToken
        +HomeRoute
    }

    class ApiLayer {
        +axios.js
        +products.js
        +seller.js
        +users.js
        +auth.js
    }

    class Pages {
        +Home
        +Products
        +ProductDetail
        +Cart
        +Sell
        +Seller
        +Profile
        +Login/Signup
        +Contact/About
    }

    App --> AuthProvider
    App --> CartProvider
    App --> ThemeProvider
    App --> RecoveryProvider
    App --> AppShell
    App --> RouteGuards
    Pages --> ApiLayer
    AuthProvider --> ApiLayer
    CartProvider --> Pages
```

**Entry:** `client/src/App.jsx`

---

## API reference (implemented)

| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/signup` | — (sends OTP email) |
| POST | `/auth/verify-signup-code` | — (creates user + tokens) |
| POST | `/login`, `/googleSignup`, `/googleLogin` | — |
| GET | `/refresh`, `/verify` | cookie / Bearer |
| POST | `/logout` | cookie |
| POST | `/auth/forgot-password`, `/auth/verify-code`, `/auth/reset-password` | — |
| POST | `/contact` | — (SMTP, contactLimiter 5/hr) |
| GET | `/products`, `/products/:id`, `/products/slug/:slug` | public (optional auth) |
| POST/PUT/PATCH/DELETE | `/products` | seller (owner) |
| GET/PATCH | `/users/me` | Bearer |
| POST | `/users/become-seller` | Bearer |
| GET | `/users/:id/shop` | public |
| GET | `/seller/stats`, `/seller/products`, `/seller/orders` | seller |
| GET | `/admin/stats`, `/admin/users`, `/admin/products` | admin |
| PATCH/DELETE | `/admin/users/:id` | admin |
| PATCH/DELETE | `/admin/products/:id`, `/admin/products/:id/archive` | admin |
