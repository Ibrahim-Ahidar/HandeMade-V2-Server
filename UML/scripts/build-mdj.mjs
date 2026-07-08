/**
 * Generates StarUML-compatible .mdj files with full diagram views.
 * Run: node uml/scripts/build-mdj.mjs
 */
import { writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import {
  uid,
  attachClassDiagram,
  attachUseCaseDiagram,
  attachActorUseCaseDiagram,
  useCaseGridLayout,
  gridLayout,
  rowLayout,
  columnLayout,
  manualLayout,
} from "./staruml-diagram.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const UML_DIR = join(__dirname, "..");

function attr(parentId, name, type, opts = {}) {
  const aId = uid();
  const { defaultValue, ...rest } = opts;
  return {
    element: {
      _type: "UMLAttribute",
      _id: aId,
      _parent: { $ref: parentId },
      name,
      visibility: "public",
      isStatic: false,
      isLeaf: false,
      type,
      isReadOnly: false,
      isOrdered: false,
      isUnique: false,
      isDerived: false,
      aggregation: "none",
      isID: false,
      ...(defaultValue !== undefined ? { defaultValue } : {}),
      ...rest,
    },
    id: aId,
  };
}

function umlClass(modelId, name, attributes = [], stereotype = "") {
  const classId = uid();
  const attrs = attributes.map((a) => {
    if (Array.isArray(a)) {
      const [n, t] = a;
      return attr(classId, n, t).element;
    }
    return attr(classId, a.name, a.type, { defaultValue: a.defaultValue }).element;
  });
  const cls = {
    _type: "UMLClass",
    _id: classId,
    _parent: { $ref: modelId },
    name,
    stereotype,
    visibility: "public",
    attributes: attrs,
    isAbstract: false,
    isFinalSpecialization: false,
    isLeaf: false,
    isActive: false,
  };
  return { element: cls, id: classId };
}

function actorUseCaseLink(actorId, useCaseId) {
  const assocId = uid();
  const end1Id = uid();
  const end2Id = uid();
  return {
    _type: "UMLAssociation",
    _id: assocId,
    _parent: { $ref: actorId },
    name: "",
    end1: {
      _type: "UMLAssociationEnd",
      _id: end1Id,
      _parent: { $ref: assocId },
      reference: { $ref: actorId },
      visibility: "public",
      navigable: true,
      aggregation: "none",
      multiplicity: "",
      isReadOnly: false,
      isOrdered: false,
      isUnique: false,
      isDerived: false,
      isID: false,
    },
    end2: {
      _type: "UMLAssociationEnd",
      _id: end2Id,
      _parent: { $ref: assocId },
      reference: { $ref: useCaseId },
      visibility: "public",
      navigable: true,
      aggregation: "none",
      multiplicity: "",
      isReadOnly: false,
      isOrdered: false,
      isUnique: false,
      isDerived: false,
      isID: false,
    },
    visibility: "public",
    isDerived: false,
  };
}

function mergePositionMaps(...maps) {
  const merged = new Map();
  for (const m of maps) m.forEach((v, k) => merged.set(k, v));
  return merged;
}

function association(ownerId, name, end1Ref, end2Ref, mult1 = "1", mult2 = "*") {
  const assocId = uid();
  const end1Id = uid();
  const end2Id = uid();
  return {
    _type: "UMLAssociation",
    _id: assocId,
    _parent: { $ref: ownerId },
    name,
    end1: {
      _type: "UMLAssociationEnd",
      _id: end1Id,
      _parent: { $ref: assocId },
      reference: { $ref: end1Ref },
      visibility: "public",
      navigable: true,
      aggregation: mult2 === "0..1" && name === "hasShop" ? "composite" : "none",
      multiplicity: mult1,
      isReadOnly: false,
      isOrdered: false,
      isUnique: false,
      isDerived: false,
      isID: false,
    },
    end2: {
      _type: "UMLAssociationEnd",
      _id: end2Id,
      _parent: { $ref: assocId },
      reference: { $ref: end2Ref },
      visibility: "public",
      navigable: true,
      aggregation: "none",
      multiplicity: mult2,
      isReadOnly: false,
      isOrdered: false,
      isUnique: false,
      isDerived: false,
      isID: false,
    },
    visibility: "public",
    isDerived: false,
  };
}

function actor(modelId, name) {
  const aId = uid();
  return {
    element: {
      _type: "UMLActor",
      _id: aId,
      _parent: { $ref: modelId },
      name,
      visibility: "public",
    },
    id: aId,
  };
}

function useCase(modelId, name) {
  const ucId = uid();
  return {
    element: {
      _type: "UMLUseCase",
      _id: ucId,
      _parent: { $ref: modelId },
      name,
      visibility: "public",
    },
    id: ucId,
  };
}

function project(name, models) {
  const projectId = uid();
  return {
    _type: "Project",
    _id: projectId,
    name,
    ownedElements: models.map((m) => ({
      ...m,
      _parent: { $ref: projectId },
    })),
  };
}

function model(name, elements = []) {
  const modelId = uid();
  return {
    model: {
      _type: "UMLModel",
      _id: modelId,
      name,
      visibility: "public",
      ownedElements: elements.map((e) => ({
        ...e,
        _parent: { $ref: modelId },
      })),
    },
    id: modelId,
  };
}

function writeMdj(filename, data) {
  const path = join(UML_DIR, filename);
  writeFileSync(path, JSON.stringify(data, null, 2), "utf8");
  console.log(`Wrote ${path}`);
}

/** Linear pipeline: step classes + associations + one class diagram. */
function buildLinearPipeline(modelName, diagramName, stepDefs, layout, diagramOptions = {}) {
  const m = model(modelName, []);
  const nodes = stepDefs.map((s) => {
    if (typeof s === "string") return umlClass(m.id, s, []);
    return umlClass(m.id, s.name, s.attrs ?? [], s.stereotype ?? "");
  });
  m.model.ownedElements.push(...nodes.map((n) => n.element));
  const assocs = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const label = stepDefs[i]?.stereotype?.includes("planned") ? "planned" : "then";
    assocs.push(association(nodes[i].id, i === 0 ? "" : label, nodes[i].id, nodes[i + 1].id, "1", "1"));
  }
  m.model.ownedElements.push(...assocs);
  const positions =
    layout === "column"
      ? columnLayout(nodes.map((n) => n.id), 140, 40, diagramOptions.gapY ?? 95)
      : rowLayout(nodes.map((n) => n.id), 40, 200, diagramOptions.gapX ?? 165);
  attachClassDiagram(m.model, diagramName, nodes.map((n) => n.element), assocs, positions, {
    defaultDiagram: diagramOptions.defaultDiagram ?? false,
    suppressAttrs: true,
    associationDirection: layout === "column" ? "vertical" : "horizontal",
  });
  return m.model;
}

// ─── 01 Class Diagram ───────────────────────────────────────────────────────
function buildClassDiagram() {
  const domain = model("Domain", []);
  const mId = domain.id;
  const owned = domain.model.ownedElements;

  const user = umlClass(mId, "User", [
    ["_id", "ObjectId"],
    ["username", "String"],
    ["email", "String"],
    ["password", "String"],
    ["profilePicture", "String"],
    ["role", "String"],
    ["isSeller", "Boolean"],
    ["isBanned", "Boolean"],
    ["refreshToken", "String"],
    ["createdAt", "Date"],
    ["updatedAt", "Date"],
  ]);
  const shop = umlClass(mId, "Shop", [
    ["name", "String"],
    ["bio", "String"],
    ["location", "String"],
  ]);
  const product = umlClass(mId, "Product", [
    ["_id", "ObjectId"],
    ["seller", "ObjectId"],
    ["name", "String"],
    ["slug", "String"],
    ["price", "Number"],
    ["category", "String"],
    ["description", "String"],
    ["images", "String[]"],
    ["stock", "Number"],
    ["status", "String"],
    ["rating", "Number"],
    ["reviewCount", "Number"],
    ["soldCount", "Number"],
  ]);
  const passwordReset = umlClass(mId, "PasswordReset", [
    ["userId", "ObjectId"],
    ["otpHash", "String"],
    ["expiresAt", "Date"],
    ["attempts", "Number"],
    ["resetToken", "String"],
  ]);
  const signupVerification = umlClass(mId, "SignupVerification", [
    ["email", "String"],
    ["username", "String"],
    ["passwordHash", "String"],
    ["otpHash", "String"],
    ["expiresAt", "Date"],
    ["attempts", "Number"],
    ["signupToken", "String"],
  ]);
  const order = umlClass(mId, "Order", [["buyer", "ObjectId"], ["total", "Number"], ["status", "String"], ["paymentStatus", "String"]], "planned B3");
  const orderItem = umlClass(mId, "OrderItem", [["product", "ObjectId"], ["seller", "ObjectId"], ["name", "String"], ["price", "Number"], ["quantity", "Number"]], "planned B3");
  const review = umlClass(mId, "Review", [["product", "ObjectId"], ["user", "ObjectId"], ["rating", "Number"], ["comment", "String"]], "planned B4");
  const contact = umlClass(mId, "ContactMessage", [["name", "String"], ["email", "String"], ["subject", "String"], ["message", "String"], ["status", "String"]], "planned B4 inbox");

  const domainClasses = [user, shop, product, passwordReset, signupVerification, order, orderItem, review, contact];
  owned.push(...domainClasses.map((c) => c.element));
  const domainAssocs = [
    association(user.id, "hasShop", user.id, shop.id, "1", "0..1"),
    association(user.id, "sells", user.id, product.id, "1", "0..*"),
    association(user.id, "buys", user.id, order.id, "1", "0..*"),
    association(order.id, "contains", order.id, orderItem.id, "1", "1..*"),
    association(product.id, "hasReviews", product.id, review.id, "1", "0..*"),
    association(user.id, "writes", user.id, review.id, "1", "0..*"),
    association(user.id, "recovery", user.id, passwordReset.id, "1", "0..*"),
    association(signupVerification.id, "creates", signupVerification.id, user.id, "1", "0..1"),
  ];
  owned.push(...domainAssocs);

  attachClassDiagram(
    domain.model,
    "Domain",
    domainClasses.map((c) => c.element),
    domainAssocs,
    manualLayout({
      [user.id]: { left: 40, top: 260 },
      [shop.id]: { left: 40, top: 60 },
      [product.id]: { left: 380, top: 140 },
      [passwordReset.id]: { left: 40, top: 480 },
      [signupVerification.id]: { left: 40, top: 640 },
      [order.id]: { left: 380, top: 380 },
      [orderItem.id]: { left: 720, top: 380 },
      [review.id]: { left: 720, top: 140 },
      [contact.id]: { left: 380, top: 560 },
    }),
    { defaultDiagram: true }
  );

  const backend = model("BackendLayers", []);
  const bId = backend.id;
  const bOwned = backend.model.ownedElements;
  const express = umlClass(bId, "ExpressApp", [["server.js", "entry"]]);
  const routes = umlClass(bId, "Routes", [
    ["signupRouter", "Router"],
    ["adminRouter", "Router"],
    ["contactRouter", "Router"],
    ["productsRouter", "Router"],
    ["usersRouter", "Router"],
    ["sellerRouter", "Router"],
  ]);
  const middleware = umlClass(bId, "Middleware", [
    ["verifyJWT", "fn"],
    ["requireSeller", "fn"],
    ["requireAdmin", "fn"],
    ["errorHandler", "fn"],
  ]);
  const controllers = umlClass(bId, "Controllers", [
    ["productController", "module"],
    ["userController", "module"],
    ["adminController", "module"],
    ["contactController", "module"],
    ["signupController", "module"],
  ]);
  const modelsCls = umlClass(bId, "Models", [
    ["User", "Mongoose"],
    ["Product", "Mongoose"],
    ["PasswordReset", "Mongoose"],
    ["SignupVerification", "Mongoose"],
  ]);
  const backendClasses = [express, routes, middleware, controllers, modelsCls];
  bOwned.push(...backendClasses.map((c) => c.element));
  const backendAssocs = [
    association(express.id, "routes", express.id, routes.id, "1", "1"),
    association(routes.id, "middleware", routes.id, middleware.id, "1", "1"),
    association(middleware.id, "controllers", middleware.id, controllers.id, "1", "1"),
    association(controllers.id, "models", controllers.id, modelsCls.id, "1", "1"),
  ];
  bOwned.push(...backendAssocs);

  attachClassDiagram(
    backend.model,
    "BackendLayers",
    backendClasses.map((c) => c.element),
    backendAssocs,
    rowLayout(backendClasses.map((c) => c.id), 40, 120, 240),
    { defaultDiagram: true }
  );

  const frontend = model("Frontend", []);
  const fId = frontend.id;
  const fOwned = frontend.model.ownedElements;
  const app = umlClass(fId, "App", []);
  const authProv = umlClass(fId, "AuthProvider", [["status", "String"], ["accessToken", "String"]]);
  const cartProv = umlClass(fId, "CartProvider", [["cart", "Product[]"]]);
  const apiLayer = umlClass(fId, "ApiLayer", [["axios.js", "module"], ["products.js", "module"]]);
  const pages = umlClass(fId, "Pages", [["Products", "page"], ["Cart", "page"], ["Sell", "page"]]);
  const frontendClasses = [app, authProv, cartProv, apiLayer, pages];
  fOwned.push(...frontendClasses.map((c) => c.element));
  const frontendAssocs = [
    association(app.id, "auth", app.id, authProv.id, "1", "1"),
    association(app.id, "cart", app.id, cartProv.id, "1", "1"),
    association(pages.id, "api", pages.id, apiLayer.id, "1", "1"),
    association(app.id, "pages", app.id, pages.id, "1", "1"),
  ];
  fOwned.push(...frontendAssocs);

  attachClassDiagram(
    frontend.model,
    "Frontend",
    frontendClasses.map((c) => c.element),
    frontendAssocs,
    manualLayout({
      [app.id]: { left: 40, top: 160 },
      [authProv.id]: { left: 280, top: 60 },
      [cartProv.id]: { left: 280, top: 260 },
      [pages.id]: { left: 520, top: 160 },
      [apiLayer.id]: { left: 760, top: 160 },
    }),
    { defaultDiagram: true }
  );

  const overall = model("OverallArchitecture", []);
  const oId = overall.id;
  const oOwned = overall.model.ownedElements;
  const client = umlClass(oId, "Client", [["stack", "React 19 + Vite"]], "layer");
  const api = umlClass(oId, "ExpressAPI", [["stack", "Express 5 + JWT"]], "layer");
  const mongo = umlClass(oId, "MongoDB", [["stack", "Mongoose"]], "layer");
  const cloudinary = umlClass(oId, "Cloudinary", [["purpose", "product images"]], "external");
  const smtp = umlClass(oId, "SMTP", [["purpose", "signup OTP + reset + contact"]], "external");
  const domainUser = umlClass(oId, "User", [["_id", "ObjectId"], ["isSeller", "Boolean"]], "entity");
  const domainProduct = umlClass(oId, "Product", [["_id", "ObjectId"], ["seller", "ObjectId"]], "entity");
  const overallClasses = [client, api, mongo, cloudinary, smtp, domainUser, domainProduct];
  oOwned.push(...overallClasses.map((c) => c.element));
  const overallAssocs = [
    association(client.id, "HTTPS", client.id, api.id, "1", "1"),
    association(api.id, "persist", api.id, mongo.id, "1", "1"),
    association(mongo.id, "stores", mongo.id, domainUser.id, "1", "1"),
    association(mongo.id, "stores", mongo.id, domainProduct.id, "1", "1"),
    association(api.id, "upload", api.id, cloudinary.id, "1", "1"),
    association(api.id, "email", api.id, smtp.id, "1", "1"),
  ];
  oOwned.push(...overallAssocs);

  attachClassDiagram(
    overall.model,
    "Overall Architecture",
    overallClasses.map((c) => c.element),
    overallAssocs,
    manualLayout({
      [client.id]: { left: 40, top: 200 },
      [api.id]: { left: 320, top: 200 },
      [mongo.id]: { left: 600, top: 200 },
      [domainUser.id]: { left: 560, top: 400 },
      [domainProduct.id]: { left: 760, top: 400 },
      [cloudinary.id]: { left: 320, top: 400 },
      [smtp.id]: { left: 320, top: 520 },
    }),
    { defaultDiagram: true, suppressAttrs: false }
  );

  writeMdj(
    "01-class-diagram.mdj",
    project("HandeMade — Class Diagrams", [domain.model, backend.model, frontend.model, overall.model])
  );
}

// ─── 02 Pipeline ────────────────────────────────────────────────────────────
function buildPipeline() {
  const http = buildLinearPipeline(
    "HTTPRequest",
    "HTTP Request Pipeline",
    [
      "HTTP Request",
      "Helmet",
      "CORS",
      "Rate Limit",
      "Cookie Parser",
      "JSON Body",
      "Mongo Sanitize",
      "Auth Chain",
      "Controller",
      "MongoDB / External",
      "JSON Response",
    ],
    "column",
    { gapY: 88 }
  );

  const auth = buildLinearPipeline(
    "AuthToken",
    "Auth Token Pipeline",
    [
      "Login / Signup",
      "Issue Tokens",
      "Store Refresh Hash",
      "API Call + Bearer",
      "401 Response",
      "GET /refresh",
      "Retry Request",
      "Proactive Refresh 13min",
    ],
    "row",
    { gapX: 155 }
  );

  const productCreate = buildLinearPipeline(
    "ProductCreate",
    "Product Create Pipeline",
    [
      "Sell Wizard /sell",
      "FormData multipart",
      "POST /products",
      "verifyJWT",
      "writeLimiter",
      "multer 5x5MB",
      "Cloudinary or base64",
      "createProduct",
      "Auto isSeller",
      "productMapper",
      "201 Created",
    ],
    "column",
    { gapY: 82 }
  );

  const buyerJourney = buildLinearPipeline(
    "BuyerJourney",
    "Buyer Journey Pipeline",
    [
      "Guest Home / About",
      "Signup / Login",
      "Browse /products",
      "Product Detail",
      "Add to Cart localStorage",
      "Cart Page",
      "Checkout Modal",
      { name: "POST /orders", stereotype: "planned B3" },
      { name: "Stripe Payment", stereotype: "planned B5" },
      { name: "Order Confirmed", stereotype: "planned B3" },
    ],
    "column",
    { gapY: 78 }
  );

  const devWorkflow = buildLinearPipeline(
    "DevWorkflow",
    "Dev Workflow Pipeline",
    [
      "Developer",
      "MongoDB + .env",
      "npm run seed",
      "server npm run dev",
      "client npm run dev",
      "API + SPA",
      "npm run lint",
      "npm run build",
    ],
    "row",
    { defaultDiagram: true, gapX: 140 }
  );

  const signupVerify = buildLinearPipeline(
    "SignupVerification",
    "Signup Verification Pipeline",
    [
      "POST /signup",
      "Validate credentials",
      "Store SignupVerification",
      "SMTP OTP email",
      "POST /auth/verify-signup-code",
      "Verify 6-digit code",
      "Create User",
      "Issue tokens",
    ],
    "column",
    { gapY: 82 }
  );

  const contactForm = buildLinearPipeline(
    "ContactForm",
    "Contact Form Pipeline",
    [
      "Contact page",
      "POST /contact",
      "contactLimiter 5/hr",
      "Validate fields",
      "SMTP to CONTACT_TO",
      "200 Message sent",
    ],
    "column",
    { gapY: 82 }
  );

  writeMdj(
    "02-pipeline.mdj",
    project("HandeMade — Pipelines", [http, auth, signupVerify, contactForm, productCreate, buyerJourney, devWorkflow])
  );
}

// ─── 03 Use Cases ───────────────────────────────────────────────────────────
function buildUseCases() {
  const ucModel = model("UseCases", []);
  const mId = ucModel.id;
  const owned = ucModel.model.ownedElements;

  const guest = actor(mId, "Guest");
  const buyer = actor(mId, "Buyer");
  const seller = actor(mId, "Seller");
  const admin = actor(mId, "Admin");
  const actors = [guest, buyer, seller, admin];
  owned.push(...actors.map((a) => a.element));

  const guestCases = [
    "View Home",
    "Read About",
    "Submit Contact",
    "Sign Up OTP",
    "Verify Signup",
    "Log In",
    "Reset Password",
  ].map((n) => useCase(mId, n));
  const buyerCases = ["Browse Products", "Filter Search", "Product Detail", "Manage Cart", "Checkout", "Write Review", "Favorites", "Profile"].map((n) => useCase(mId, n));
  const sellerCases = ["Become Seller", "List Product", "Upload Images", "Edit Product", "Seller Dashboard", "View Orders", "Update Order Status"].map((n) => useCase(mId, n));
  const adminCases = [
    "View Stats",
    "List Users",
    "Ban Users",
    "Moderate Products",
    "Delete User",
  ].map((n) => useCase(mId, n));
  const allCases = [...guestCases, ...buyerCases, ...sellerCases, ...adminCases];
  owned.push(...allCases.map((uc) => uc.element));

  const assocs = [];
  guestCases.forEach((uc) => assocs.push(actorUseCaseLink(guest.id, uc.id)));
  buyerCases.forEach((uc) => assocs.push(actorUseCaseLink(buyer.id, uc.id)));
  sellerCases.forEach((uc) => assocs.push(actorUseCaseLink(seller.id, uc.id)));
  adminCases.forEach((uc) => assocs.push(actorUseCaseLink(admin.id, uc.id)));
  owned.push(...assocs);

  // Per-actor diagrams (clean, 2-column grids)
  attachActorUseCaseDiagram(ucModel.model, "Admin Use Cases", admin.element, adminCases.map((u) => u.element), assocs, {
    actorPos: { left: 80, top: 280 },
    caseOrigin: { left: 280, top: 40 },
    cols: 2,
    colW: 240,
    rowH: 98,
    defaultDiagram: false,
  });
  attachActorUseCaseDiagram(
    ucModel.model,
    "Seller Use Cases",
    seller.element,
    sellerCases.map((u) => u.element),
    assocs,
    { actorPos: { left: 80, top: 320 }, caseOrigin: { left: 280, top: 40 }, cols: 2, colW: 240, rowH: 98, defaultDiagram: false }
  );
  attachActorUseCaseDiagram(
    ucModel.model,
    "Buyer Use Cases",
    buyer.element,
    buyerCases.map((u) => u.element),
    assocs,
    { actorPos: { left: 80, top: 340 }, caseOrigin: { left: 280, top: 40 }, cols: 2, colW: 240, rowH: 98, defaultDiagram: false }
  );
  attachActorUseCaseDiagram(
    ucModel.model,
    "Guest Use Cases",
    guest.element,
    guestCases.map((u) => u.element),
    assocs,
    { actorPos: { left: 80, top: 260 }, caseOrigin: { left: 280, top: 40 }, cols: 2, colW: 240, rowH: 98, defaultDiagram: true }
  );

  // Overview — 4 quadrants (no overlapping columns)
  const actorPositions = new Map([
    [guest.id, { left: 80, top: 200 }],
    [buyer.id, { left: 920, top: 200 }],
    [seller.id, { left: 80, top: 700 }],
    [admin.id, { left: 920, top: 700 }],
  ]);
  const useCasePositions = mergePositionMaps(
    useCaseGridLayout(
      guestCases.map((c) => c.id),
      260,
      50,
      2,
      240,
      98
    ),
    useCaseGridLayout(
      buyerCases.map((c) => c.id),
      1100,
      50,
      2,
      240,
      98
    ),
    useCaseGridLayout(
      sellerCases.map((c) => c.id),
      260,
      550,
      2,
      240,
      98
    ),
    useCaseGridLayout(
      adminCases.map((c) => c.id),
      1100,
      640,
      1,
      240,
      98
    )
  );

  attachUseCaseDiagram(
    ucModel.model,
    "Use Cases Overview",
    actors.map((a) => a.element),
    allCases.map((uc) => uc.element),
    assocs,
    { actors: actorPositions, useCases: useCasePositions },
    { defaultDiagram: false }
  );

  writeMdj("03-use-cases.mdj", project("HandeMade — Use Cases", [ucModel.model]));
}

// ─── 04 ADR Records ─────────────────────────────────────────────────────────
function buildAdr() {
  const adrModel = model("ArchitectureDecisions", []);
  const mId = adrModel.id;
  const adrData = [
    { name: "ADR-001", title: "JWT access + httpOnly refresh cookie", status: "Accepted", date: "2026-07-06" },
    { name: "ADR-002", title: "Client-side cart localStorage", status: "Accepted", date: "2026-07-06" },
    { name: "ADR-003", title: "Seller auto-promotion on first listing", status: "Accepted", date: "2026-07-06" },
    { name: "ADR-004", title: "Cloudinary with base64 dev fallback", status: "Accepted", date: "2026-07-06" },
    { name: "ADR-005", title: "Craft x Command design system", status: "Accepted", date: "2026-07-06" },
    { name: "ADR-006", title: "Auth-gated marketplace dual-shell UX", status: "Accepted", date: "2026-07-07" },
    { name: "ADR-007", title: "Security hardening middleware stack", status: "Accepted", date: "2026-07-07" },
    { name: "ADR-008", title: "API response shape split legacy compat", status: "Accepted", date: "2026-07-06" },
    { name: "ADR-009", title: "Orders + Stripe deferred B3/B5", status: "Proposed", date: "2026-07-07" },
    { name: "ADR-010", title: "Email OTP signup verification flow", status: "Accepted", date: "2026-07-08" },
    { name: "ADR-011", title: "Admin moderation API at /admin", status: "Accepted", date: "2026-07-08" },
    { name: "ADR-012", title: "Contact form SMTP-only no persistence", status: "Accepted", date: "2026-07-08" },
  ];
  const adrs = adrData.map((d) =>
    umlClass(
      mId,
      d.name,
      [
        { name: "title", type: "String", defaultValue: d.title },
        { name: "status", type: "String", defaultValue: d.status },
        { name: "date", type: "String", defaultValue: d.date },
      ],
      d.title
    )
  );
  adrModel.model.ownedElements.push(...adrs.map((a) => a.element));

  const timelineAssocs = [];
  for (let i = 0; i < adrs.length - 1; i++) {
    timelineAssocs.push(association(adrs[i].id, "then", adrs[i].id, adrs[i + 1].id, "1", "1"));
  }
  adrModel.model.ownedElements.push(...timelineAssocs);

  const accepted = adrs.filter((_, i) => adrData[i].status === "Accepted");
  const proposed = adrs.filter((_, i) => adrData[i].status === "Proposed");
  const statusAssocs = proposed.length
    ? [association(accepted[accepted.length - 1].id, "next", accepted[accepted.length - 1].id, proposed[0].id, "1", "1")]
    : [];
  if (statusAssocs.length) adrModel.model.ownedElements.push(...statusAssocs);

  attachClassDiagram(
    adrModel.model,
    "ADR Timeline",
    adrs.map((a) => a.element),
    timelineAssocs,
    rowLayout(adrs.map((a) => a.id), 40, 200, 175),
    { suppressAttrs: true }
  );

  attachClassDiagram(
    adrModel.model,
    "ADR Status",
    [...accepted, ...proposed].map((a) => a.element),
    statusAssocs,
    manualLayout({
      ...Object.fromEntries(accepted.map((a, i) => [a.id, { left: 40 + (i % 4) * 200, top: 40 + Math.floor(i / 4) * 140 }])),
      ...(proposed[0] ? { [proposed[0].id]: { left: 40, top: 320 } } : {}),
    }),
    { suppressAttrs: false }
  );

  attachClassDiagram(
    adrModel.model,
    "ADR Records",
    adrs.map((a) => a.element),
    [],
    gridLayout(adrs.map((a) => a.id), 3, 40, 40, 300, 150),
    { defaultDiagram: true }
  );

  writeMdj("04-adr-records.mdj", project("HandeMade — ADR Records", [adrModel.model]));
}

mkdirSync(UML_DIR, { recursive: true });
buildClassDiagram();
buildPipeline();
buildUseCases();
buildAdr();
console.log("Done — all .mdj files include diagram views.");
