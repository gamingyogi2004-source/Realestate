import { db } from '../db.js';
import { slugify } from '../security/password.js';

export function parseProperty(row) {
  if (!row) return null;
  let images = [];
  let amenities = [];
  try { images = JSON.parse(row.images_json || '[]'); } catch { images = []; }
  try { amenities = JSON.parse(row.amenities_json || '[]'); } catch { amenities = []; }
  const { images_json, amenities_json, featured, owner_id, ...rest } = row;
  return {
    ...rest,
    images,
    amenities,
    featured: Boolean(featured),
    ownerId: owner_id,
  };
}

export function uniqueSlug(title, excludeId = null) {
  const base = slugify(title) || 'property';
  let candidate = base;
  let counter = 2;
  while (true) {
    const existing = excludeId
      ? db.prepare('SELECT id FROM properties WHERE slug = ? AND id != ?').get(candidate, excludeId)
      : db.prepare('SELECT id FROM properties WHERE slug = ?').get(candidate);
    if (!existing) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

export function serializePropertyInput(body) {
  const images = body.images.map((src) => String(src).trim())
    .filter((src) => src.startsWith('/images/') || /^https:\/\//i.test(src));
  return {
    title: body.title,
    subtitle: body.subtitle ?? '',
    description: body.description,
    price: body.price,
    listing_type: body.listingType,
    property_type: body.propertyType,
    status: body.status ?? 'draft',
    bedrooms: body.bedrooms,
    bathrooms: body.bathrooms,
    area_sqm: body.areaSqm,
    year_built: body.yearBuilt ?? null,
    city: body.city,
    neighborhood: body.neighborhood ?? '',
    address: body.address ?? '',
    country: body.country ?? 'Portugal',
    images_json: JSON.stringify(images.length ? images : ['/images/hero-architecture.jpg']),
    amenities_json: JSON.stringify(body.amenities ?? []),
    featured: body.featured ? 1 : 0,
  };
}
