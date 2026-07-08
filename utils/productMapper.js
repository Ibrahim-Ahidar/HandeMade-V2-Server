export function mapProductToClient(product) {
  const doc = product?.toObject ? product.toObject() : product;
  if (!doc) return null;

  const seller = doc.seller;
  const artisan =
    seller && typeof seller === "object" && seller._id
      ? {
          id: String(seller._id),
          name: seller.shop?.name || seller.username,
          bio: seller.shop?.bio,
          location: seller.shop?.location,
          avatar: seller.profilePicture,
        }
      : {
          id: String(seller || ""),
          name: "Artisan",
        };

  return {
    id: String(doc._id),
    name: doc.name,
    price: doc.price,
    originalPrice: doc.originalPrice,
    category: doc.category,
    description: doc.description,
    longDescription: doc.longDescription,
    images: doc.images,
    artisan,
    stock: doc.stock,
    rating: doc.rating ?? 0,
    reviewCount: doc.reviewCount ?? 0,
    featured: doc.featured ?? false,
    tags: doc.tags ?? [],
    dimensions: doc.dimensions,
    materials: doc.materials,
    slug: doc.slug,
    status: doc.status,
    createdAt: doc.createdAt?.toISOString?.() ?? doc.createdAt,
  };
}

export function mapProductsToClient(products) {
  return products.map(mapProductToClient).filter(Boolean);
}
