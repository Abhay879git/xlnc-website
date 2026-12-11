import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
const dbFile = path.join(dataDir, 'xlnc_db.json');
const { Pool } = pg;
let pool = null;
let state = null;
let writeQueue = Promise.resolve();

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const DEFAULT_HOME_CONTENT = {
  hero_eyebrow: 'XLNC Prime Developers · Mumbai, India',
  hero_title: 'Architecture Crafted for Enduring Distinction.',
  hero_description: "From South Mumbai's historic Girgaon precinct to next-generation executive spaces, XLNC Prime Developers unites structural discipline, refined residences, and modern engineering.",
  hero_primary_label: 'Explore XLNC Astro',
  hero_secondary_label: 'View All Developments',
  company_eyebrow: 'About XLNC Prime Developers',
  company_title: 'Thoughtful Places. Lasting Value.',
  company_description: 'XLNC Prime Developers is a Mumbai real estate company focused on shaping thoughtful places to live and work, with careful planning, considered design, and lasting value for the communities they serve.',
  portfolio_eyebrow: 'Curated Portfolio',
  portfolio_title: 'Featured Developments',
  portfolio_link_label: 'Complete Portfolio',
  contact_eyebrow: 'Private Consultation',
  contact_title: 'Connect with XLNC Prime Developers',
  contact_description: 'Request official floor plans, schedule a site briefing at Khadilkar Road, Girgaon, or register priority interest for XLNC Chambers.',
  contact_email: 'Xlncprimedevlop@gmail.com',
  contact_location: 'Khadilkar Road & Navakal Path, Girgaon, Mumbai',
};

function normalizeBunnyUrls(value) {
  const zone = process.env.BUNNY_STORAGE_ZONE?.trim();
  const region = process.env.BUNNY_STORAGE_REGION?.trim();
  const cdnUrl = process.env.BUNNY_CDN_URL?.trim().replace(/\/+$/, '');

  // Leave all data untouched until the Bunny destination is fully configured.
  if (!zone || !cdnUrl) return value;

  if (typeof value === 'string') {
    try {
      const asset = new URL(value);
      const expectedHost = region ? `${region}.storage.bunnycdn.com` : null;
      const storagePrefix = `/${zone}/`;

      if (
        asset.protocol === 'https:' &&
        asset.hostname.endsWith('.storage.bunnycdn.com') &&
        (!expectedHost || asset.hostname === expectedHost) &&
        asset.pathname.startsWith(storagePrefix)
      ) {
        const objectPath = asset.pathname.slice(storagePrefix.length);
        return `${cdnUrl}/${objectPath}${asset.search}${asset.hash}`;
      }
    } catch {
      // Keep malformed or non-URL values exactly as stored.
    }

    return value;
  }

  if (Array.isArray(value)) {
    return value.map(normalizeBunnyUrls);
  }

  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      value[key] = normalizeBunnyUrls(item);
    }
  }

  return value;
}

function ensureSiteSettings(data) {
  normalizeBunnyUrls(data);
  data.site_settings = {
    home_hero_image: '',
    ...(data.site_settings || {}),
    home_content: { ...DEFAULT_HOME_CONTENT, ...(data.site_settings?.home_content || {}) },
  };
  return data;
}

function createSeedData() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPass = process.env.ADMIN_PASSWORD;

  return {
    nextId: 100,
    admins: [
      {
        id: 1,
        email: adminEmail,
        password_hash: bcrypt.hashSync(adminPass, 10),
        name: 'XLNC Prime Administrator',
      },
    ],
    projects: [
      {
        id: 1,
        slug: 'xlnc-astro',
        name: 'XLNC ASTRO',
        location: 'Khadilkar Road & Navakal Path, Girgaon, Mumbai',
        status: 'Residential & Commercial Tower',
        tagline:
          'Ground + 23 Storeys of thoughtfully crafted residences, G + 2 commercial retail, and automated basement parking in the heart of Girgaon.',
        overview:
          'Life at XLNC Astro is designed for your ultimate leisure and infinite comfort. The project is truly a class apart with each detail defined for you to spend leisurely days and pleasant evenings filled with idyllic moments to cherish with your loved ones. Absolute care is taken for your safety and comfort, while stepping out places heritage, transit, hospitals, and South Mumbai landmarks minutes away.',
        tower_summary: {
          elevation: 'Ground + 23 Storeys (Residential & Commercial Spaces)',
          commercial: 'G + 2 Commercial (Height 2.9 Mtr + 2.9 Mtr Mezzanine)',
          parking: 'Automated Basement Parking System (40 Cars · Width 26 Mtr · Height 13 Mtr)',
          configurations: '722 Sq. Ft. (67.13 Sq. Mtr) & 2.5 BHK 810 Sq. Ft. (75.37 Sq. Mtr) Carpet Area',
        },
        amenities: [
          'Grand Entrance Lobby',
          'Automated Basement Parking System (40 Vehicles — Sections A-A & B-B)',
          'Garden on Terrace with Open Gym',
          'ISI Certified 2 Lifts & 2 Staircases',
          'Earthquake Resistant Construction',
          'Fire Safety & Fire Fighting Infrastructure',
          'Wide Passage Flooring with Vitrified Tiles',
          '24 x 7 CCTV Surveillance & Security System',
          'G + 2 Commercial Spaces (Full Glass First Floor, Decorative Grills, Composite Marble Flooring)',
        ],
        specifications: [
          {
            category: 'Flooring',
            items: [
              'Main flat flooring: premium vitrified marbonite tiles (Johnson / Kajaria / Cera)',
              'Anti-skid flooring in Toilet & Bath',
              'Commercial spaces: Composite Marble Flooring & Pavers outside shop',
            ],
          },
          {
            category: 'Framing & Doors / Windows',
            items: [
              'All windows, W.C. & Bath framing double pattie (Brown / White Marble / Grey Photo Frame)',
              'Fire rated flush door & designer laminated flush doors with elegant handles and branded locks',
              'Wooden door frames for main door & bedrooms',
              'Anodised / powder coated Aluminium sliding windows with one-way glasses & MS Railing / Grill',
            ],
          },
          {
            category: 'Kitchen Platform',
            items: [
              'Black Marble, Grey, Natural Stone & Designer wall tiles',
              'Provision for fresh air Exhaust Fan',
              'Electric points for Fridge & Washing Machine',
            ],
          },
          {
            category: 'Bath & W.C.',
            items: [
              'Quality concealed plumbing & designer bathroom with modern sanitaryware',
              'Designer wall tiles up to beam bottom with anti-skid floor tiles',
              'Marble Stone / Slab door frame & branded designer C.P. fittings (Jaguar, Seiko & other brands)',
              'Provision for hot water geyser for shower & fresh air exhaust fan',
            ],
          },
          {
            category: 'Electrical, Walls & Waterproofing',
            items: [
              'Concealed electricity points (Polycab, Havells, Anchor, RR Kabel) & switches (Havells, Anchor, Roma)',
              'Adequate electric, AC & TV points',
              'Good quality waterproofing in WC, Bathroom and all sunk areas',
              'Gypsum finished internal walls with quality internal & external paint',
            ],
          },
        ],
        floor_plans_data: [
          {
            name: 'Residence Type A — 722 Sq. Ft.',
            carpetArea: '67.13 Sq. Mtr / 722 Sq. Ft.',
            rooms: [
              { label: 'Living Room', dimensions: '5.14 x 3.84 m', area: '19.73 Sq. Mtr (212 Sq. Ft.)' },
              { label: 'Bedroom 1', dimensions: '4.25 x 3.63 m', area: '15.42 Sq. Mtr (165 Sq. Ft.)' },
              { label: 'Attached Bathroom', dimensions: '2.67 x 1.20 m', area: '3.20 Sq. Mtr (34.47 Sq. Ft.)' },
              { label: 'Bedroom 2', dimensions: '—', area: '13.15 Sq. Mtr (141 Sq. Ft.)' },
              { label: 'Kitchen', dimensions: '2.05 x 3.66 m', area: '7.50 Sq. Mtr (80.00 Sq. Ft.)' },
              { label: 'Common Toilet', dimensions: '1.20 x 2.12 m', area: '2.54 Sq. Mtr (27 Sq. Ft.)' },
            ],
          },
          {
            name: 'Residence Type B — 2.5 BHK (810 Sq. Ft.)',
            carpetArea: '75.37 Sq. Mtr / 810 Sq. Ft.',
            rooms: [
              { label: 'Living Room', dimensions: '5.14 x 3.84 m', area: '19.73 Sq. Mtr (212 Sq. Ft.)' },
              { label: 'Bedroom', dimensions: '4.40 x 3.63 m', area: '15.97 Sq. Mtr (171 Sq. Ft.)' },
              { label: 'Attached Toilet', dimensions: '2.67 x 1.20 m', area: '3.20 Sq. Mtr (34.00 Sq. Ft.)' },
              { label: 'Master Bedroom', dimensions: '—', area: '12.69 Sq. Mtr (136 Sq. Ft.)' },
              { label: 'Kids Bedroom', dimensions: '2.05 x 3.38 m', area: '6.92 Sq. Mtr (74.00 Sq. Ft.)' },
              { label: 'Kitchen', dimensions: '1.83 x 4.15 m', area: '7.59 Sq. Mtr (81.00 Sq. Ft.)' },
              { label: 'Common Toilet', dimensions: '1.20 x 2.12 m', area: '2.54 Sq. Mtr (27 Sq. Ft.)' },
            ],
          },
          {
            name: 'Automated Basement Parking & Commercial Retail',
            carpetArea: '40 Automated Car Bays · G + 2 Commercial',
            rooms: [
              { label: 'Basement Section A-A', dimensions: '26 Mtr Width · 13 Mtr Ht', area: 'Bays 01 to 25 (Robotic Automated)' },
              { label: 'Basement Section B-B', dimensions: '26 Mtr Width · 13 Mtr Ht', area: 'Bays 26 to 40 (Robotic Automated)' },
              { label: 'Commercial Level', dimensions: '2.9 Mtr + 2.9 Mtr Mezzanine', area: 'G + 2 Full Glass & Decorative Grills' },
            ],
          },
        ],
        location_highlights: [
          { label: 'Site Junction', detail: 'Khadilkar Road & Navakal Path (Girgaon)' },
          { label: 'Phadke Ganpati Mandir', detail: '05 mins' },
          { label: 'C.P. Tank Circle', detail: '05 mins' },
          { label: 'Madhav Baug', detail: '07 mins' },
          { label: 'Charni Rd Railway Station', detail: '10 mins' },
          { label: 'Saifee Hospital', detail: '10 mins' },
          { label: 'HN Reliance Hospital', detail: '10 mins' },
          { label: 'Bhuleshwar Market', detail: '10 mins' },
          { label: 'Girgaon Chowpatty', detail: '15 mins' },
          { label: 'Mumbadevi Temple', detail: '15 mins' },
        ],
        hero_image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1800&q=80',
        brochure_url: '',
        is_demo: false,
        display_order: 1,
      },
      {
        id: 2,
        slug: 'xlnc-chambers',
        name: 'XLNC CHAMBERS',
        location: 'Location To Be Confirmed',
        status: 'Upcoming Development',
        tagline: 'Bespoke executive & commercial architecture under planning by XLNC Prime Developers.',
        overview:
          '[DEMONSTRATION CONTENT] XLNC Chambers is an upcoming flagship development by XLNC Prime Developers. Site location, floor plate metrics, and official brochure specifications are currently To Be Confirmed and will be published through the Admin Dashboard upon formal announcement.',
        tower_summary: {
          elevation: 'To Be Confirmed',
          commercial: 'To Be Confirmed',
          parking: 'To Be Confirmed',
          configurations: 'To Be Confirmed',
        },
        amenities: [
          '[DEMONSTRATION] Executive Arrival Lobby',
          '[DEMONSTRATION] Integrated Access & 24x7 Security',
          '[DEMONSTRATION] Dedicated Parking & Concierge',
        ],
        specifications: [
          {
            category: 'Specifications',
            items: ['Official engineering and finish specifications will be announced upon project launch.'],
          },
        ],
        floor_plans_data: [],
        location_highlights: [
          { label: 'Location Status', detail: 'Location To Be Confirmed' },
          { label: 'Private Previews', detail: 'Register interest via the enquiry form' },
        ],
        hero_image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=80',
        brochure_url: '',
        is_demo: true,
        display_order: 2,
      },
    ],
    project_media: [
      {
        id: 1,
        project_id: 1,
        category: 'exterior',
        title: 'Tower Elevation Study [Demonstration Visual]',
        caption: '23-storey architectural massing with curved corner bays and G+2 podium. Upload brochure renders in Admin.',
        file_url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=80',
        is_demo: true,
      },
      {
        id: 2,
        project_id: 1,
        category: 'exterior',
        title: 'Commercial Podium & Night Lighting [Demonstration Visual]',
        caption: 'G+2 commercial facade featuring full-glass first floor and decorative jaali grilles.',
        file_url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=80',
        is_demo: true,
      },
      {
        id: 3,
        project_id: 1,
        category: 'interior',
        title: 'Vitrified Marbonite Living Space [Demonstration Visual]',
        caption: 'Reflects Johnson/Kajaria/Cera vitrified flooring & gypsum finished walls from brochure specs.',
        file_url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=80',
        is_demo: true,
      },
      {
        id: 4,
        project_id: 1,
        category: 'interior',
        title: 'Curved Corner Master Suite [Demonstration Visual]',
        caption: 'Inspired by the curved panoramic window bay shown in the XLNC Astro unit floor plans.',
        file_url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=80',
        is_demo: true,
      },
      {
        id: 5,
        project_id: 1,
        category: 'floorplan',
        title: 'Floor Plan Placeholder [Demonstration Visual]',
        caption: 'See verified room-by-room dimensions in the Floor Plan schedule below.',
        file_url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1400&q=80',
        is_demo: true,
      },
      {
        id: 6,
        project_id: 2,
        category: 'exterior',
        title: 'Commercial Concept Study [Demonstration Visual]',
        caption: 'Placeholder pending official XLNC Chambers renders.',
        file_url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80',
        is_demo: true,
      },
    ],
    construction_updates: [
      {
        id: 1,
        project_id: 1,
        milestone_title: 'Site Survey & Mobilization at Khadilkar Road [Demonstration Milestone]',
        update_date: '2026-10-18',
        phase_badge: 'Site Preparation',
        description:
          '[DEMONSTRATION CONTENT] Site boundary verification at Khadilkar Road & Navakal Path junction. Upload actual dated site photography & videos via Admin.',
        media_items: [
          {
            type: 'image',
            url: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1400&q=80',
            caption: 'Site Preparation [Demonstration Visual]',
          },
        ],
        is_demo: true,
      },
      {
        id: 2,
        project_id: 1,
        milestone_title: 'Automated Basement Excavation Planning [Demonstration Milestone]',
        update_date: '2026-11-26',
        phase_badge: 'Substructure',
        description:
          '[DEMONSTRATION CONTENT] Engineering coordination for the 13-meter height automated basement parking pit (40-car robotic bay layout).',
        media_items: [
          {
            type: 'image',
            url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=80',
            caption: 'Substructure Engineering [Demonstration Visual]',
          },
        ],
        is_demo: true,
      },
      {
        id: 3,
        project_id: 2,
        milestone_title: 'Architectural Feasibility & Concept Design [Demonstration Milestone]',
        update_date: '2026-11-12',
        phase_badge: 'Planning Phase',
        description:
          '[DEMONSTRATION CONTENT] Master planning and architectural massing studies in progress. Location remains To Be Confirmed.',
        media_items: [
          {
            type: 'image',
            url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1400&q=80',
            caption: 'Concept Planning [Demonstration Visual]',
          },
        ],
        is_demo: true,
      },
    ],
    enquiries: [],
    site_settings: {
      home_hero_image: '',
      home_content: { ...DEFAULT_HOME_CONTENT },
    },
  };
}

export function readDb() {
  if (state) return ensureSiteSettings(state);
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The database has not been initialized. Set DATABASE_URL and restart the service.');
  }
  if (fs.existsSync(dbFile)) state = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  else state = createSeedData();
  return ensureSiteSettings(state);
}

export async function writeDb(data) {
  ensureSiteSettings(data);
  state = data;
  const serialized = JSON.stringify(data);
  if (pool) {
    writeQueue = writeQueue.catch(() => {}).then(() => pool.query(
      `INSERT INTO xlnc_app_state (id, payload, updated_at)
       VALUES (1, $1::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE
       SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [serialized],
    ));
    await writeQueue;
    return;
  }
  const tempFile = `${dbFile}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tempFile, dbFile);
}

export function nextId(data) {
  data.nextId = (data.nextId || 100) + 1;
  return data.nextId;
}

export async function initDatabase() {
  if (process.env.DATABASE_URL) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ...(process.env.PGSSLMODE === 'require' ? { ssl: { rejectUnauthorized: false } } : {}),
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    await pool.query(`CREATE TABLE IF NOT EXISTS xlnc_app_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const result = await pool.query('SELECT payload FROM xlnc_app_state WHERE id = 1');
    state = result.rows[0]?.payload || createSeedData();
  } else {
    if (process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is required in production.');
    state = fs.existsSync(dbFile) ? JSON.parse(fs.readFileSync(dbFile, 'utf8')) : createSeedData();
  }

  const db = state;
  const configuredEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD;
  const existing = db.admins?.find((admin) => admin.email.toLowerCase() === configuredEmail) || db.admins?.[0];
  const passwordMatches = existing && bcrypt.compareSync(configuredPassword, existing.password_hash);
  db.admins = [{
    id: existing?.id || 1,
    email: configuredEmail,
    password_hash: passwordMatches ? existing.password_hash : bcrypt.hashSync(configuredPassword, 12),
    name: existing?.name || 'XLNC Prime Administrator',
  }];
  await writeDb(db);
}

export async function closeDatabase() {
  if (pool) await pool.end();
}
