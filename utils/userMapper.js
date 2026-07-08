export function mapUserToClient(user) {
  const doc = user?.toObject ? user.toObject() : user;
  if (!doc) return null;

  return {
    id: String(doc._id),
    username: doc.username,
    email: doc.email,
    profilePicture: doc.profilePicture,
    role: doc.role,
    isSeller: doc.isSeller ?? false,
    isBanned: doc.isBanned ?? false,
    shop: doc.shop ?? {},
    favorites: (doc.favorites ?? []).map(String),
    createdAt: doc.createdAt?.toISOString?.() ?? doc.createdAt,
  };
}
