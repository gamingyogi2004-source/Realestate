import { db, initSchema, nowIso } from './db.js';
import { hashPassword } from './security/password.js';

export const PERMISSIONS = [
  ['favorites:read', 'Save and view favorite listings', 'listings'],
  ['properties:read', 'Access the property management catalogue', 'properties'],
  ['properties:create', 'Create new property listings', 'properties'],
  ['properties:update', 'Edit existing property listings', 'properties'],
  ['properties:publish', 'Publish and unpublish property listings', 'properties'],
  ['properties:delete', 'Delete property listings', 'properties'],
  ['properties:manage_any', 'Manage listings belonging to any owner', 'properties'],
  ['inquiries:read', 'View property inquiries', 'inquiries'],
  ['inquiries:manage', 'Update inquiry status', 'inquiries'],
  ['users:read', 'View user accounts', 'administration'],
  ['users:manage', 'Create, edit and remove user accounts', 'administration'],
  ['roles:read', 'View roles and permissions', 'administration'],
  ['roles:manage', 'Create roles and change permission assignments', 'administration'],
  ['audit:read', 'View security and activity audit logs', 'administration'],
  ['analytics:read', 'View dashboard metrics and activity charts', 'analytics'],
];

const ROLE_PERMISSIONS = {
  admin: PERMISSIONS.map(([code]) => code),
  agent: [
    'favorites:read', 'properties:read', 'properties:create', 'properties:update',
    'properties:publish', 'properties:delete', 'inquiries:read', 'inquiries:manage',
    'analytics:read',
  ],
  customer: ['favorites:read'],
};

const PROPERTIES = [
  {
    slug: 'casa-serena-comporta',
    title: 'Casa Serena',
    subtitle: 'A sculptural coastal villa carved into the Comporta ridge',
    description: 'Casa Serena is an exercise in quiet monumentality. Honed travertine planes meet bronze-framed glass to frame uninterrupted views over the Atlantic pine forest and a still reflecting pool. The main volume opens onto a shaded outdoor living room, while four private suites occupy a separate wing for complete privacy. Crafted with local artisans, every material is left honest: lime-washed plaster, smoked oak, raw linen and hand-glazed ceramic.',
    price: 4850000, listingType: 'sale', propertyType: 'villa', status: 'published',
    bedrooms: 5, bathrooms: 5, areaSqm: 612, yearBuilt: 2023,
    city: 'Comporta', neighborhood: 'Praia do Pego', address: 'Estrada da Areia, 12', country: 'Portugal',
    images: ['/images/hero-architecture.jpg', '/images/villa-pool.jpg', '/images/living-neutral.jpg', '/images/kitchen-marble.jpg', '/images/bedroom-nordic.jpg'],
    amenities: ['Infinity pool', 'Sea view', 'Private garden', 'Wine cellar', 'Smart home', 'Outdoor kitchen', 'Guest suite', 'Solar panels'],
    featured: 1, views: 1284,
  },
  {
    slug: 'the-atelier-penthouse-lisbon',
    title: 'The Atelier Penthouse',
    subtitle: 'Double-height glass, warm walnut and the whole of Lisbon at your feet',
    description: 'Occupying the top two floors of a restored 1950s modernist tower, The Atelier Penthouse pairs gallery-scale proportions with a deeply tactile interior. A double-height living room wraps around a corner terrace with a fire pit and views across the Tagus. Bespoke walnut joinery, a marble kitchen island and a private lift landing complete a residence designed for both solitude and entertaining.',
    price: 3690000, listingType: 'sale', propertyType: 'penthouse', status: 'published',
    bedrooms: 4, bathrooms: 4, areaSqm: 385, yearBuilt: 2021,
    city: 'Lisbon', neighborhood: 'Príncipe Real', address: 'Rua Dom Pedro V, 88', country: 'Portugal',
    images: ['/images/penthouse-fire.jpg', '/images/penthouse-windows.jpg', '/images/penthouse-deco.jpg', '/images/living-walnut.jpg', '/images/kitchen-island.jpg'],
    amenities: ['Panoramic terrace', 'Private lift', 'Concierge', 'Fireplace', 'Climate control', 'Fitness access', 'Parking'],
    featured: 1, views: 2130,
  },
  {
    slug: 'villa-horizonte-algarve',
    title: 'Villa Horizonte',
    subtitle: 'An infinity edge suspended between limestone cliffs and sea',
    description: 'Perched above the Algarve coastline, Villa Horizonte dissolves the boundary between architecture and horizon. A 22-metre infinity pool runs the length of the glass pavilion, while cantilevered concrete eaves keep interiors cool through the summer. Three en-suite bedrooms, a cinema lounge and a sunken fire terrace make this an effortless year-round retreat.',
    price: 6200000, listingType: 'sale', propertyType: 'villa', status: 'published',
    bedrooms: 6, bathrooms: 6, areaSqm: 740, yearBuilt: 2024,
    city: 'Lagos', neighborhood: 'Ponta da Piedade', address: 'Rua do Farol, 4', country: 'Portugal',
    images: ['/images/villa-pool.jpg', '/images/villa-concrete.jpg', '/images/house-glass.jpg', '/images/living-curve.jpg', '/images/bedroom-linen.jpg'],
    amenities: ['Infinity pool', 'Sea view', 'Cinema room', 'Outdoor kitchen', 'Private gym', 'Smart home', 'Gated entry'],
    featured: 1, views: 987,
  },
  {
    slug: 'casa-alba-porto',
    title: 'Casa Alba',
    subtitle: 'A calm, light-filled townhouse in the heart of Foz do Douro',
    description: 'Behind a restrained limestone façade, Casa Alba unfolds as a sequence of luminous rooms around a planted courtyard. Oak floors, arched openings and a sculptural staircase give the home a timeless warmth, while a fully equipped kitchen and rooftop terrace bring modern ease. Steps from the seafront promenade and the city’s finest restaurants.',
    price: 1950000, listingType: 'sale', propertyType: 'townhouse', status: 'published',
    bedrooms: 4, bathrooms: 3, areaSqm: 290, yearBuilt: 2020,
    city: 'Porto', neighborhood: 'Foz do Douro', address: 'Rua do Passeio Alegre, 31', country: 'Portugal',
    images: ['/images/editorial-atelier.jpg', '/images/house-alchemy.jpg', '/images/kitchen-marble.jpg', '/images/bedroom-oak.jpg'],
    amenities: ['Courtyard garden', 'Rooftop terrace', 'Fireplace', 'Bicycle storage', 'Underfloor heating'],
    featured: 0, views: 642,
  },
  {
    slug: 'monolith-house-sintra',
    title: 'Monolith House',
    subtitle: 'Brutalist serenity nestled in the Sintra hills',
    description: 'Conceived as a single gesture of board-formed concrete and glass, Monolith House sits quietly among cork oaks. Floor-to-ceiling glazing draws the changing light through a minimal palette of stone, oak and clay. The lower level holds a private studio, sauna and wine room; above, three bedrooms open to a long cantilevered deck.',
    price: 2980000, listingType: 'sale', propertyType: 'villa', status: 'published',
    bedrooms: 4, bathrooms: 4, areaSqm: 468, yearBuilt: 2022,
    city: 'Sintra', neighborhood: 'Quinta da Beloura', address: 'Estrada de Monserrate, 7', country: 'Portugal',
    images: ['/images/villa-concrete.jpg', '/images/house-courtyard.jpg', '/images/living-walnut.jpg', '/images/kitchen-island.jpg', '/images/bedroom-nordic.jpg'],
    amenities: ['Private pool', 'Sauna', 'Wine cellar', 'Forest view', 'Studio', 'Solar panels'],
    featured: 1, views: 815,
  },
  {
    slug: 'maison-verre-cascais',
    title: 'Maison Verre',
    subtitle: 'Transparent architecture with a landscaped water court',
    description: 'Maison Verre is built around a shallow water court that mirrors its slender steel-and-glass pavilions. The open-plan living volume flows seamlessly to a sheltered dining terrace, while the bedroom wing offers complete acoustic seclusion. A study in proportion, reflection and restraint, ten minutes from Cascais marina.',
    price: 4100000, listingType: 'sale', propertyType: 'villa', status: 'published',
    bedrooms: 5, bathrooms: 5, areaSqm: 520, yearBuilt: 2023,
    city: 'Cascais', neighborhood: 'Quinta da Marinha', address: 'Rua das Dunas, 19', country: 'Portugal',
    images: ['/images/house-glass.jpg', '/images/house-courtyard.jpg', '/images/living-neutral.jpg', '/images/bedroom-linen.jpg'],
    amenities: ['Water court', 'Private pool', 'Golf nearby', 'Smart home', 'Guest suite', 'Parking'],
    featured: 0, views: 723,
  },
  {
    slug: 'rua-prata-residence-lisbon',
    title: 'Rua Prata Residence',
    subtitle: 'A refined apartment with gallery proportions in Chiado',
    description: 'Set within a beautifully restored Pombaline building, Rua Prata Residence combines original plasterwork and tall shuttered windows with a contemporary interior of pale stone and brushed brass. The generous living room opens onto a private balcony overlooking tiled rooftops, and every bedroom is a calm, sound-insulated sanctuary.',
    price: 1450000, listingType: 'sale', propertyType: 'apartment', status: 'published',
    bedrooms: 3, bathrooms: 3, areaSqm: 198, yearBuilt: 2019,
    city: 'Lisbon', neighborhood: 'Chiado', address: 'Rua da Prata, 142', country: 'Portugal',
    images: ['/images/living-neutral.jpg', '/images/kitchen-marble.jpg', '/images/bedroom-oak.jpg', '/images/house-alchemy.jpg'],
    amenities: ['Private balcony', 'Concierge', 'Restored heritage', 'Climate control', 'Storage'],
    featured: 0, views: 1102,
  },
  {
    slug: 'the-garden-loft-porto',
    title: 'The Garden Loft',
    subtitle: 'A serene ground-floor residence with a private walled garden',
    description: 'Designed around a mature olive tree and a quiet walled garden, The Garden Loft offers the privacy of a house with the ease of apartment living. Full-height glazing bathes the open kitchen and living space in soft northern light; bespoke oak cabinetry and a linen-covered daybed make the home feel immediately settled.',
    price: 8900, listingType: 'rent', propertyType: 'apartment', status: 'published',
    bedrooms: 2, bathrooms: 2, areaSqm: 142, yearBuilt: 2022,
    city: 'Porto', neighborhood: 'Cedofeita', address: 'Rua de Cedofeita, 205', country: 'Portugal',
    images: ['/images/living-curve.jpg', '/images/kitchen-island.jpg', '/images/bedroom-linen.jpg'],
    amenities: ['Private garden', 'Furnished', 'Underfloor heating', 'Pet friendly', 'Bicycle storage'],
    featured: 0, views: 408,
  },
  {
    slug: 'sky-terrace-suite-lisbon',
    title: 'Sky Terrace Suite',
    subtitle: 'A turnkey penthouse with a 90 m² planted terrace',
    description: 'A light-filled penthouse designed for slow mornings and long evenings above the city. The terrace is divided into a dining pergola, a lounge around an outdoor fireplace and a herb garden, while inside, travertine floors and a sculptural marble kitchen set a calm, enduring tone. Available furnished on a flexible annual lease.',
    price: 12500, listingType: 'rent', propertyType: 'penthouse', status: 'published',
    bedrooms: 3, bathrooms: 3, areaSqm: 245, yearBuilt: 2021,
    city: 'Lisbon', neighborhood: 'Avenida da Liberdade', address: 'Avenida da Liberdade, 210', country: 'Portugal',
    images: ['/images/penthouse-deco.jpg', '/images/penthouse-fire.jpg', '/images/living-walnut.jpg', '/images/bedroom-oak.jpg'],
    amenities: ['Panoramic terrace', 'Furnished', 'Concierge', 'Parking', 'Climate control', 'Outdoor fireplace'],
    featured: 0, views: 519,
  },
  {
    slug: 'villa-oliveira-evora',
    title: 'Villa Oliveira',
    subtitle: 'A contemporary country estate framed by ancient olive groves',
    description: 'Set on three hectares of rolling Alentejo land, Villa Oliveira is a low, horizontal composition of whitewashed volumes, deep verandas and local limestone. A long lap pool anchors the south façade; inside, thick walls keep the house cool, and a barn conversion offers a separate guest annex and workshop.',
    price: 3450000, listingType: 'sale', propertyType: 'estate', status: 'published',
    bedrooms: 7, bathrooms: 6, areaSqm: 680, yearBuilt: 2020,
    city: 'Évora', neighborhood: 'Monsaraz', address: 'Herdade da Oliveira, S/N', country: 'Portugal',
    images: ['/images/house-courtyard.jpg', '/images/villa-minimal.jpg', '/images/kitchen-marble.jpg', '/images/living-neutral.jpg', '/images/bedroom-nordic.jpg'],
    amenities: ['Olive grove', 'Lap pool', 'Guest annex', 'Workshop', 'Private well', 'Outdoor kitchen'],
    featured: 0, views: 356,
  },
];

async function seed() {
  initSchema();

  // Permissions (upsert)
  const permIds = {};
  const insertPerm = db.prepare('INSERT OR IGNORE INTO permissions (code, description, category) VALUES (?, ?, ?)');
  const getPerm = db.prepare('SELECT id FROM permissions WHERE code = ?');
  for (const [code, desc, category] of PERMISSIONS) {
    insertPerm.run(code, desc, category);
    permIds[code] = getPerm.get(code).id;
  }

  // Roles
  const roleIds = {};
  const roleDescriptions = {
    admin: 'Full platform administration: users, roles, permissions, listings, inquiries and audit logs.',
    agent: 'Property advisor: create and manage own listings and respond to inquiries.',
    customer: 'Private client: browse listings, save favorites and submit inquiries.',
  };
  const insertRole = db.prepare('INSERT OR IGNORE INTO roles (name, description, is_system) VALUES (?, ?, 1)');
  const getRole = db.prepare('SELECT id FROM roles WHERE name = ?');
  for (const name of Object.keys(ROLE_PERMISSIONS)) {
    insertRole.run(name, roleDescriptions[name]);
    roleIds[name] = getRole.get(name).id;
  }
  const setPerm = db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
  for (const [roleName, codes] of Object.entries(ROLE_PERMISSIONS)) {
    for (const code of codes) setPerm.run(roleIds[roleName], permIds[code]);
  }

  // Demo users (only created if no users exist)
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c === 0) {
    const demos = [
      ['Elena Vasconcelos', 'admin@aurelia.estates', 'Admin@2026Secure!', roleIds.admin, '+351 910 000 001'],
      ['Mateus Ferreira', 'agent@aurelia.estates', 'Agent@2026Secure!', roleIds.agent, '+351 910 000 002'],
      ['Clara Lindqvist', 'customer@aurelia.estates', 'Customer@2026Secure!', roleIds.customer, '+351 910 000 003'],
    ];
    for (const [name, email, password, roleId, phone] of demos) {
      const hash = await hashPassword(password);
      db.prepare('INSERT INTO users (name, email, password_hash, role_id, phone) VALUES (?, ?, ?, ?, ?)')
        .run(name, email, hash, roleId, phone);
    }
    console.log('Created demo accounts: admin@aurelia.estates / agent@aurelia.estates / customer@aurelia.estates');
  }

  const agentId = db.prepare("SELECT id FROM users WHERE email = 'agent@aurelia.estates'").get()?.id ?? null;
  const adminId = db.prepare("SELECT id FROM users WHERE email = 'admin@aurelia.estates'").get()?.id ?? null;
  const customerId = db.prepare("SELECT id FROM users WHERE email = 'customer@aurelia.estates'").get()?.id ?? null;

  if (db.prepare('SELECT COUNT(*) c FROM properties').get().c === 0) {
    const stmt = db.prepare(`
      INSERT INTO properties (
        slug, title, subtitle, description, price, listing_type, property_type, status,
        bedrooms, bathrooms, area_sqm, year_built, city, neighborhood, address, country,
        images_json, amenities_json, featured, views, owner_id
      ) VALUES (
        @slug, @title, @subtitle, @description, @price, @listingType, @propertyType, @status,
        @bedrooms, @bathrooms, @areaSqm, @yearBuilt, @city, @neighborhood, @address, @country,
        @images_json, @amenities_json, @featured, @views, @owner_id
      )
    `);
    for (const p of PROPERTIES) {
      stmt.run({
        ...p,
        images_json: JSON.stringify(p.images),
        amenities_json: JSON.stringify(p.amenities),
        owner_id: p.slug === 'casa-serena-comporta' ? adminId : agentId,
      });
    }
    console.log(`Seeded ${PROPERTIES.length} properties`);
  }

  if (db.prepare('SELECT COUNT(*) c FROM inquiries').get().c === 0) {
    const sampleInquiries = [
      [1, customerId, 'Clara Lindqvist', 'clara@example.com', '+46 70 123 4567', 'We would love to arrange a private viewing of Casa Serena next weekend. Is the guest wing available separately?', 'new'],
      [2, null, 'Henrik Sørensen', 'henrik@example.com', '+45 20 554 112', 'Could you share the floor plans and annual condominium fees for The Atelier Penthouse?', 'contacted'],
      [3, customerId, 'Clara Lindqvist', 'clara@example.com', '+46 70 123 4567', 'Interested in Villa Horizonte. We are relocating from Stockholm and would appreciate a video tour first.', 'new'],
      [5, null, 'Sofia Almeida', 'sofia@example.com', '+351 912 345 678', 'Is Monolith House available for a site visit with our architect this month?', 'closed'],
    ];
    const stmt = db.prepare(`
      INSERT INTO inquiries (property_id, user_id, name, email, phone, message, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const row of sampleInquiries) stmt.run(...row);
    console.log('Seeded sample inquiries');
  }

  if (db.prepare('SELECT COUNT(*) c FROM audit_logs').get().c === 0) {
    const events = [
      [adminId, 'admin@aurelia.estates', 'system.seed', 'system', '', 'success', { properties: PROPERTIES.length }],
      [agentId, 'agent@aurelia.estates', 'property.create', 'property', '1', 'success', { title: 'Casa Serena' }],
      [adminId, 'admin@aurelia.estates', 'property.status_change', 'property', '2', 'success', { from: 'draft', to: 'published' }],
      [customerId, 'customer@aurelia.estates', 'inquiry.create', 'inquiry', '1', 'success', { propertyId: 1 }],
    ];
    const stmt = db.prepare(`
      INSERT INTO audit_logs (actor_id, actor_email, action, entity_type, entity_id, status, details_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const [actor, email, action, type, id, status, details] of events) {
      stmt.run(actor, email, action, type, id, status, JSON.stringify(details));
    }
  }
  console.log('Database ready:', db.name);
}

// Allow direct CLI invocation: node server/seed.js
if (process.argv[1]?.endsWith('seed.js')) {
  seed().catch((err) => { console.error(err); process.exit(1); });
}

export default seed;
