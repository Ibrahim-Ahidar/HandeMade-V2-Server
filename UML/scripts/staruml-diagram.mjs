/**
 * StarUML diagram view builders — generates UMLClassDiagram / UMLUseCaseDiagram
 * with class views, association views, and grid layout.
 */
import { randomBytes } from "crypto";

const usedIds = new Set();
export function uid() {
  let next;
  do {
    next = `HM${randomBytes(9).toString("base64").replace(/[+/=]/g, "A")}=`;
  } while (usedIds.has(next));
  usedIds.add(next);
  return next;
}

const FONT = "Arial;13;0";
const FONT_BOLD = "Arial;13;1";
const LINE = "#000000";
const FILL = "#ffffff";
const EDGE_FILL = "#d7fffc";

function baseView(type, parentId, extra = {}) {
  return {
    _type: type,
    _id: uid(),
    _parent: { $ref: parentId },
    visible: true,
    enabled: true,
    lineColor: LINE,
    fillColor: FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: true,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    autoResize: false,
    ...extra,
  };
}

function labelView(parentId, text, opts = {}) {
  return baseView("LabelView", parentId, {
    underline: false,
    horizontalAlignment: 2,
    verticalAlignment: 5,
    text: text ?? "",
    ...opts,
  });
}

function classDimensions(classEl, suppressAttrs = false) {
  const attrs = suppressAttrs ? 0 : (classEl.attributes?.length ?? 0);
  const names = [classEl.name, classEl.stereotype, ...(classEl.attributes ?? []).map((a) => `${a.name}: ${a.type}`)];
  const width = Math.min(280, Math.max(140, ...names.map((n) => (n?.length ?? 0) * 7 + 28)));
  const visibleRows = suppressAttrs ? 0 : attrs;
  const height = 25 + visibleRows * 15 + (visibleRows > 0 ? 10 : 5);
  return { width, height };
}

/** Build a UMLClassView tree for a UMLClass model element. */
export function createClassView(diagramId, classEl, left, top, suppressAttrs = false) {
  const viewId = uid();
  const { width, height } = classDimensions(classEl, suppressAttrs);
  const attrs = suppressAttrs ? [] : (classEl.attributes ?? []);

  const stereotypeLabel = labelView(viewId, classEl.stereotype || "", {
    visible: Boolean(classEl.stereotype),
    left: left + 5,
    top: top + 5,
    width: width - 10,
    height: 13,
    font: FONT,
  });

  const nameLabel = labelView(viewId, classEl.name, {
    left: left + 5,
    top: top + (classEl.stereotype ? 18 : 5),
    width: width - 10,
    height: 13,
    font: FONT_BOLD,
  });

  const namespaceLabel = labelView(viewId, "", { visible: false, left: -300, top: -264, width: 0, height: 13 });
  const propertyLabel = labelView(viewId, "", { visible: false, left: -300, top: -264, width: 0, height: 13 });

  const nameCompId = uid();
  const nameCompartment = {
    _type: "UMLNameCompartmentView",
    _id: nameCompId,
    _parent: { $ref: viewId },
    model: { $ref: classEl._id },
    subViews: [stereotypeLabel, nameLabel, namespaceLabel, propertyLabel],
    visible: true,
    enabled: true,
    lineColor: LINE,
    fillColor: FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: true,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    left,
    top,
    width,
    height: 25,
    autoResize: false,
    stereotypeLabel: { $ref: stereotypeLabel._id },
    nameLabel: { $ref: nameLabel._id },
    namespaceLabel: { $ref: namespaceLabel._id },
    propertyLabel: { $ref: propertyLabel._id },
  };

  const attrCompId = uid();
  const attrViews = attrs.map((a, i) =>
    baseView("UMLAttributeView", attrCompId, {
      model: { $ref: a._id },
      left: left + 5,
      top: top + 25 + i * 15,
      width: width - 10,
      height: 13,
      underline: false,
      text: `+${a.name}: ${a.type}`,
      horizontalAlignment: 0,
      verticalAlignment: 5,
    })
  );

  const attrCompartment = {
    _type: "UMLAttributeCompartmentView",
    _id: attrCompId,
    _parent: { $ref: viewId },
    model: { $ref: classEl._id },
    subViews: attrViews,
    visible: !suppressAttrs && attrs.length > 0,
    enabled: true,
    lineColor: LINE,
    fillColor: FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: true,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    left,
    top: top + 25,
    width,
    height: attrs.length * 15 + 5,
    autoResize: false,
  };

  const opCompId = uid();
  const operationCompartment = {
    _type: "UMLOperationCompartmentView",
    _id: opCompId,
    _parent: { $ref: viewId },
    model: { $ref: classEl._id },
    visible: false,
    enabled: true,
    lineColor: LINE,
    fillColor: FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: true,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    left: left - 40,
    top: top + 25,
    width,
    height: 10,
    autoResize: false,
  };

  const tplCompId = uid();
  const templateCompartment = {
    _type: "UMLTemplateParameterCompartmentView",
    _id: tplCompId,
    _parent: { $ref: viewId },
    model: { $ref: classEl._id },
    visible: false,
    enabled: true,
    lineColor: LINE,
    fillColor: FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: true,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    left: -200,
    top: -176,
    width: 10,
    height: 10,
    autoResize: false,
  };

  const classView = {
    _type: "UMLClassView",
    _id: viewId,
    _parent: { $ref: diagramId },
    model: { $ref: classEl._id },
    subViews: [nameCompartment, attrCompartment, operationCompartment, templateCompartment],
    visible: true,
    enabled: true,
    lineColor: LINE,
    fillColor: FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: false,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    left,
    top,
    width,
    height,
    autoResize: false,
    stereotypeDisplay: "label",
    showVisibility: true,
    showNamespace: false,
    showProperty: true,
    showType: true,
    nameCompartment: { $ref: nameCompId },
    wordWrap: false,
    suppressAttributes: suppressAttrs,
    suppressOperations: true,
    showMultiplicity: true,
    showOperationSignature: true,
    attributeCompartment: { $ref: attrCompId },
    operationCompartment: { $ref: opCompId },
    templateParameterCompartment: { $ref: tplCompId },
  };

  return {
    view: classView,
    viewId,
    box: { left, top, width, height, cx: left + width / 2, cy: top + height / 2, right: left + width, bottom: top + height },
  };
}

function edgeLabel(parentId, text, opts = {}) {
  return baseView("EdgeLabelView", parentId, {
    parentStyle: false,
    fillColor: EDGE_FILL,
    underline: false,
    horizontalAlignment: 2,
    verticalAlignment: 5,
    text: text ?? "",
    visible: text ? true : false,
    ...opts,
  });
}

function qualifierCompartment(parentId, modelRef) {
  return baseView("UMLQualifierCompartmentView", parentId, {
    model: modelRef,
    visible: false,
    left: -56,
    top: -168,
    width: 10,
    height: 10,
  });
}

/** Build UMLAssociationView between two class views. */
export function createAssociationView(diagramId, assocEl, tailView, headView, tailBox, headBox, direction = "horizontal") {
  const viewId = uid();
  let x1;
  let y1;
  let x2;
  let y2;
  if (direction === "vertical") {
    x1 = tailBox.cx;
    y1 = tailBox.bottom;
    x2 = headBox.cx;
    y2 = headBox.top;
  } else {
    x1 = tailBox.right;
    y1 = tailBox.cy;
    x2 = headBox.left;
    y2 = headBox.cy;
  }
  const points = `${x1}:${y1};${x2}:${y2}`;

  const nameLabel = edgeLabel(viewId, assocEl.name ? `+${assocEl.name}` : "", {
    left: (x1 + x2) / 2 - 20,
    top: (y1 + y2) / 2 - 20,
    width: Math.max(40, (assocEl.name?.length ?? 0) * 7),
    height: 13,
    alpha: 0,
    distance: 14,
    edgePosition: 1,
    hostEdge: { $ref: viewId },
  });
  const stereotypeLabel = edgeLabel(viewId, "", { visible: null, left: (x1 + x2) / 2, top: (y1 + y2) / 2 - 30, width: 0, height: 13, alpha: 1.57, distance: 30, edgePosition: 1, hostEdge: { $ref: viewId } });
  const propertyLabel = edgeLabel(viewId, "", { visible: false, left: (x1 + x2) / 2, top: (y1 + y2) / 2 + 10, width: 0, height: 13, alpha: -1.57, distance: 15, edgePosition: 1, hostEdge: { $ref: viewId } });

  const tailMult = edgeLabel(viewId, assocEl.end1?.multiplicity ?? "", {
    left: x1 + 8,
    top: y1 - 8,
    width: 30,
    height: 13,
    alpha: -0.52,
    distance: 25,
    edgePosition: 2,
    hostEdge: { $ref: viewId },
  });
  const headMult = edgeLabel(viewId, assocEl.end2?.multiplicity ?? "", {
    left: x2 - 28,
    top: y2 - 8,
    width: 30,
    height: 13,
    alpha: 0.52,
    distance: 25,
    edgePosition: 0,
    hostEdge: { $ref: viewId },
  });

  const tailRole = edgeLabel(viewId, assocEl.end1?.name ? `+${assocEl.end1.name}` : "", { visible: false, left: x1 + 20, top: y1 - 20, width: 60, height: 13, alpha: 0.3, distance: 47, edgePosition: 2, hostEdge: { $ref: viewId } });
  const headRole = edgeLabel(viewId, assocEl.end2?.name ? `+${assocEl.end2.name}` : "", { visible: false, left: x2 - 60, top: y2 - 20, width: 60, height: 13, alpha: -0.42, distance: 34, edgePosition: 0, hostEdge: { $ref: viewId } });
  const tailProp = edgeLabel(viewId, "", { visible: false, left: x1 + 20, top: y1 - 30, width: 0, height: 13, alpha: 0.78, distance: 40, edgePosition: 2, hostEdge: { $ref: viewId } });
  const headProp = edgeLabel(viewId, "", { visible: false, left: x2 - 20, top: y2 - 30, width: 0, height: 13, alpha: -0.78, distance: 40, edgePosition: 0, hostEdge: { $ref: viewId } });

  const tailQual = qualifierCompartment(viewId, { $ref: assocEl.end1?._id });
  const headQual = qualifierCompartment(viewId, { $ref: assocEl.end2?._id });

  return {
    _type: "UMLAssociationView",
    _id: viewId,
    _parent: { $ref: diagramId },
    model: { $ref: assocEl._id },
    subViews: [nameLabel, stereotypeLabel, propertyLabel, tailRole, tailProp, tailMult, headRole, headProp, headMult, tailQual, headQual],
    visible: true,
    enabled: true,
    lineColor: LINE,
    fillColor: EDGE_FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: false,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    head: { $ref: headView },
    tail: { $ref: tailView },
    lineStyle: 0,
    points,
    stereotypeDisplay: "label",
    showVisibility: true,
    showProperty: true,
    nameLabel: { $ref: nameLabel._id },
    stereotypeLabel: { $ref: stereotypeLabel._id },
    propertyLabel: { $ref: propertyLabel._id },
    showMultiplicity: true,
    tailRoleNameLabel: { $ref: tailRole._id },
    tailPropertyLabel: { $ref: tailProp._id },
    tailMultiplicityLabel: { $ref: tailMult._id },
    headRoleNameLabel: { $ref: headRole._id },
    headPropertyLabel: { $ref: headProp._id },
    headMultiplicityLabel: { $ref: headMult._id },
    tailQualifiersCompartment: { $ref: tailQual._id },
    headQualifiersCompartment: { $ref: headQual._id },
  };
}

/** Grid layout: returns Map classId -> {left, top} */
export function gridLayout(classIds, cols, originX, originY, cellW, cellH) {
  const positions = new Map();
  classIds.forEach((classId, i) => {
    positions.set(classId, {
      left: originX + (i % cols) * cellW,
      top: originY + Math.floor(i / cols) * cellH,
    });
  });
  return positions;
}

/** Horizontal row layout */
export function rowLayout(classIds, originX, originY, gapX, gapY = 0) {
  const positions = new Map();
  classIds.forEach((classId, i) => {
    positions.set(classId, { left: originX + i * gapX, top: originY + i * gapY });
  });
  return positions;
}

/** Vertical column layout */
export function columnLayout(classIds, originX, originY, gapY) {
  const positions = new Map();
  classIds.forEach((classId, i) => {
    positions.set(classId, { left: originX, top: originY + i * gapY });
  });
  return positions;
}

/** Manual layout from record */
export function manualLayout(entries) {
  const positions = new Map();
  for (const [classId, pos] of Object.entries(entries)) {
    positions.set(classId, pos);
  }
  return positions;
}

/**
 * Create UMLClassDiagram with views for given classes and associations.
 * Inserts diagram as FIRST element in model.ownedElements.
 */
export function attachClassDiagram(model, diagramName, classElements, associationElements, positions, options = {}) {
  const { defaultDiagram = false, suppressAttrs = false, associationDirection = "horizontal" } = options;
  const diagramId = uid();
  const diagram = {
    _type: "UMLClassDiagram",
    _id: diagramId,
    _parent: { $ref: model._id },
    name: diagramName,
    visible: true,
    defaultDiagram,
    ownedViews: [],
  };

  const viewByClassId = new Map();
  const boxByClassId = new Map();

  for (const cls of classElements) {
    const pos = positions.get(cls._id) ?? { left: 40, top: 40 };
    const { view, viewId, box } = createClassView(diagramId, cls, pos.left, pos.top, suppressAttrs);
    diagram.ownedViews.push(view);
    viewByClassId.set(cls._id, viewId);
    boxByClassId.set(cls._id, box);
  }

  for (const assoc of associationElements) {
    const end1Ref = assoc.end1?.reference?.$ref;
    const end2Ref = assoc.end2?.reference?.$ref;
    if (!end1Ref || !end2Ref) continue;
    const tailView = viewByClassId.get(end1Ref);
    const headView = viewByClassId.get(end2Ref);
    const tailBox = boxByClassId.get(end1Ref);
    const headBox = boxByClassId.get(end2Ref);
    if (!tailView || !headView || !tailBox || !headBox) continue;
    diagram.ownedViews.push(
      createAssociationView(diagramId, assoc, tailView, headView, tailBox, headBox, associationDirection)
    );
  }

  model.ownedElements.unshift(diagram);
  return diagram;
}

export function collectClassesAndAssociations(ownedElements) {
  const classes = ownedElements.filter((e) => e._type === "UMLClass");
  const associations = ownedElements.filter((e) => e._type === "UMLAssociation");
  return { classes, associations };
}

// ─── Use Case diagram views ─────────────────────────────────────────────────

/** Grid layout for use case ovals (2 columns when many cases). */
export function useCaseGridLayout(useCaseIds, originX, originY, cols, colW = 220, rowH = 92) {
  const positions = new Map();
  useCaseIds.forEach((id, i) => {
    positions.set(id, {
      left: originX + (i % cols) * colW,
      top: originY + Math.floor(i / cols) * rowH,
    });
  });
  return positions;
}

function useCaseDimensions(name) {
  const w = Math.max(168, name.length * 8 + 52);
  const h = 52;
  return { width: w, height: h };
}

function createActorView(diagramId, actorEl, left, top) {
  const viewId = uid();
  const w = 50;
  const h = 80;
  const nameLabel = labelView(viewId, actorEl.name, {
    left: left - 10,
    top: top + h - 5,
    width: w + 20,
    height: 13,
    font: FONT_BOLD,
    horizontalAlignment: 2,
  });
  return {
    view: {
      _type: "UMLActorView",
      _id: viewId,
      _parent: { $ref: diagramId },
      model: { $ref: actorEl._id },
      subViews: [nameLabel],
      visible: true,
      enabled: true,
      lineColor: LINE,
      fillColor: FILL,
      fontColor: LINE,
      font: FONT,
      parentStyle: false,
      showShadow: true,
      containerChangeable: false,
      containerExtending: true,
      left,
      top,
      width: w,
      height: h,
      autoResize: false,
      nameLabel: { $ref: nameLabel._id },
    },
    viewId,
    box: { left, top, width: w, height: h, cx: left + w / 2, cy: top + h / 2, right: left + w, bottom: top + h },
  };
}

function createUseCaseView(diagramId, ucEl, left, top) {
  const viewId = uid();
  const { width: w, height: h } = useCaseDimensions(ucEl.name);

  const stereotypeLabel = labelView(viewId, "", { visible: false, left: left + 8, top: top + 6, width: 0, height: 13 });
  const nameLabel = labelView(viewId, ucEl.name, {
    left: left + 12,
    top: top + 18,
    width: w - 24,
    height: 13,
    font: FONT,
    horizontalAlignment: 2,
  });
  const namespaceLabel = labelView(viewId, "", { visible: false, left: -300, top: -264, width: 0, height: 13 });
  const propertyLabel = labelView(viewId, "", { visible: false, left: -300, top: -264, width: 0, height: 13 });

  const nameCompId = uid();
  const nameCompartment = {
    _type: "UMLNameCompartmentView",
    _id: nameCompId,
    _parent: { $ref: viewId },
    model: { $ref: ucEl._id },
    subViews: [stereotypeLabel, nameLabel, namespaceLabel, propertyLabel],
    visible: true,
    enabled: true,
    lineColor: LINE,
    fillColor: FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: true,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    left,
    top,
    width: w,
    height: h,
    autoResize: false,
    stereotypeLabel: { $ref: stereotypeLabel._id },
    nameLabel: { $ref: nameLabel._id },
    namespaceLabel: { $ref: namespaceLabel._id },
    propertyLabel: { $ref: propertyLabel._id },
  };

  return {
    view: {
      _type: "UMLUseCaseView",
      _id: viewId,
      _parent: { $ref: diagramId },
      model: { $ref: ucEl._id },
      subViews: [nameCompartment],
      visible: true,
      enabled: true,
      lineColor: LINE,
      fillColor: FILL,
      fontColor: LINE,
      font: FONT,
      parentStyle: false,
      showShadow: true,
      containerChangeable: false,
      containerExtending: true,
      left,
      top,
      width: w,
      height: h,
      autoResize: false,
      stereotypeDisplay: "label",
      nameCompartment: { $ref: nameCompId },
    },
    viewId,
    box: { left, top, width: w, height: h, cx: left + w / 2, cy: top + h / 2, right: left + w, bottom: top + h },
  };
}

function createActorUseCaseAssociationView(diagramId, assocEl, actorViewId, ucViewId, actorBox, ucBox) {
  const viewId = uid();
  const x1 = actorBox.right;
  const y1 = actorBox.cy;
  const x2 = ucBox.left;
  const y2 = ucBox.cy;
  return {
    _type: "UMLAssociationView",
    _id: viewId,
    _parent: { $ref: diagramId },
    model: { $ref: assocEl._id },
    subViews: [],
    visible: true,
    enabled: true,
    lineColor: LINE,
    fillColor: EDGE_FILL,
    fontColor: LINE,
    font: FONT,
    parentStyle: false,
    showShadow: true,
    containerChangeable: false,
    containerExtending: true,
    head: { $ref: ucViewId },
    tail: { $ref: actorViewId },
    lineStyle: 0,
    points: `${x1}:${y1};${x2}:${y2}`,
    showMultiplicity: false,
    showVisibility: false,
    showProperty: false,
  };
}

export function attachUseCaseDiagram(model, diagramName, actors, useCases, associations, layout, options = {}) {
  const { defaultDiagram = false } = options;
  const diagramId = uid();
  const diagram = {
    _type: "UMLUseCaseDiagram",
    _id: diagramId,
    _parent: { $ref: model._id },
    name: diagramName,
    visible: true,
    defaultDiagram,
    ownedViews: [],
  };

  const viewById = new Map();
  const boxById = new Map();

  for (const actor of actors) {
    const pos = layout.actors?.get(actor._id) ?? { left: 40, top: 40 };
    const { view, viewId, box } = createActorView(diagramId, actor, pos.left, pos.top);
    diagram.ownedViews.push(view);
    viewById.set(actor._id, viewId);
    boxById.set(actor._id, box);
  }

  for (const uc of useCases) {
    const pos = layout.useCases?.get(uc._id) ?? { left: 200, top: 40 };
    const { view, viewId, box } = createUseCaseView(diagramId, uc, pos.left, pos.top);
    diagram.ownedViews.push(view);
    viewById.set(uc._id, viewId);
    boxById.set(uc._id, box);
  }

  for (const assoc of associations) {
    const aRef = assoc.end1?.reference?.$ref ?? assoc.end2?.reference?.$ref;
    const bRef = assoc.end2?.reference?.$ref ?? assoc.end1?.reference?.$ref;
    const actorRef = actors.find((a) => a._id === aRef || a._id === bRef)?._id;
    const ucRef = useCases.find((u) => u._id === aRef || u._id === bRef)?._id;
    if (!actorRef || !ucRef) continue;
    diagram.ownedViews.push(
      createActorUseCaseAssociationView(diagramId, assoc, viewById.get(actorRef), viewById.get(ucRef), boxById.get(actorRef), boxById.get(ucRef))
    );
  }

  model.ownedElements.unshift(diagram);
  return diagram;
}

export function attachActorUseCaseDiagram(
  model,
  diagramName,
  actorElement,
  useCaseElements,
  allAssociations,
  options = {}
) {
  const actorId = actorElement._id;
  const caseIds = new Set(useCaseElements.map((u) => u._id));
  const filtered = allAssociations.filter((a) => {
    const r1 = a.end1?.reference?.$ref;
    const r2 = a.end2?.reference?.$ref;
    const linksActor = r1 === actorId || r2 === actorId;
    const linksCase = caseIds.has(r1) || caseIds.has(r2);
    return linksActor && linksCase;
  });
  const actorPos = new Map([[actorId, options.actorPos ?? { left: 60, top: 200 }]]);
  const casePos = new Map();
  const ids = useCaseElements.map((u) => u._id);
  const cols = options.cols ?? (useCaseElements.length > 5 ? 2 : 1);
  const grid = useCaseGridLayout(
    ids,
    options.caseOrigin?.left ?? 260,
    options.caseOrigin?.top ?? 40,
    cols,
    options.colW ?? 230,
    options.rowH ?? 96
  );
  grid.forEach((pos, id) => casePos.set(id, pos));
  return attachUseCaseDiagram(
    model,
    diagramName,
    [actorElement],
    useCaseElements,
    filtered,
    { actors: actorPos, useCases: casePos },
    options
  );
}
