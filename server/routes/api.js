import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import { readDb, writeDb, nextId } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRoot = process.env.UPLOADS_DIR || path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsRoot)) fs.mkdirSync(uploadsRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsRoot),
  filename: (_req, file, cb) => {
    const extensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf', 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' };
    cb(null, `${randomUUID()}${extensions[file.mimetype] || ''}`);
  },
});

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const videoTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
function createUpload(allowedTypes, fileSize = 15 * 1024 * 1024) {
  return multer({ storage, limits: { fileSize, files: 12, fields: 30, parts: 45 }, fileFilter: (_req, file, cb) => {
    if (allowedTypes.includes(file.mimetype)) cb(null, true);
    else { const error = new Error('Unsupported file type.'); error.status = 400; cb(error); }
  } });
}
const imageUpload = createUpload(imageTypes, 15 * 1024 * 1024);
const brochureUpload = createUpload(['application/pdf'], 20 * 1024 * 1024);
const progressUpload = createUpload([...imageTypes, ...videoTypes], 100 * 1024 * 1024);

function hasValidSignature(buffer, mime) {
  if (mime === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mime === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (mime === 'application/pdf') return buffer.toString('ascii', 0, 5) === '%PDF-';
  if (videoTypes.includes(mime)) return mime === 'video/webm' ? buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3 : buffer.toString('ascii', 4, 8) === 'ftyp';
  return false;
}

function verifyUpload(req, res, next) {
  const files = [...(req.file ? [req.file] : []), ...(req.files || [])];
  try {
    for (const file of files) {
      const header = Buffer.alloc(16);
      const fd = fs.openSync(file.path, 'r');
      const bytesRead = fs.readSync(fd, header, 0, header.length, 0);
      fs.closeSync(fd);
      if (!hasValidSignature(header.subarray(0, bytesRead), file.mimetype)) throw new Error('File content does not match its declared type.');
    }
    next();
  } catch (error) {
    for (const file of files) fs.promises.unlink(file.path).catch(() => {});
    res.status(400).json({ error: error.message || 'Could not validate uploaded file.' });
  }
}

function removeUpload(url) {
  if (!url?.startsWith('/uploads/')) return;
  const filePath = path.join(uploadsRoot, path.basename(url));
  if (path.dirname(filePath) === uploadsRoot) fs.promises.unlink(filePath).catch(() => {});
}

function slugify(str) {
  return str.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

router.get('/projects', (_req, res) => {
  const db = readDb();
  const sorted = [...db.projects].sort((a, b) => (a.display_order || 99) - (b.display_order || 99));
  res.json(sorted);
});

router.get('/projects/:slug', (req, res) => {
  const db = readDb();
  const project = db.projects.find((p) => p.slug === req.params.slug);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const media = db.project_media.filter((m) => m.project_id === project.id).reverse();
  const updates = db.construction_updates
    .filter((u) => u.project_id === project.id)
    .sort((a, b) => b.update_date.localeCompare(a.update_date));

  res.json({ ...project, media, construction_updates: updates });
});

router.get('/construction-progress', (req, res) => {
  const db = readDb();
  const { projectSlug } = req.query;

  const enriched = db.construction_updates
    .map((u) => {
      const p = db.projects.find((proj) => proj.id === u.project_id);
      if (!p) return null;
      return {
        ...u,
        project_name: p.name,
        project_slug: p.slug,
        project_location: p.location,
      };
    })
    .filter(Boolean)
    .filter((u) => !projectSlug || projectSlug === 'all' || u.project_slug === projectSlug)
    .sort((a, b) => b.update_date.localeCompare(a.update_date));

  res.json(enriched);
});

router.post('/enquiries', async (req, res) => {
  const { project_id, project_name, full_name, email, phone, message, website } = req.body;
  if (website) return res.status(202).json({ message: 'Your enquiry has been registered with XLNC Prime Developers.' });
  if (!full_name?.trim() || !email?.trim() || !phone?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (full_name.trim().length > 120 || email.trim().length > 254 || phone.trim().length > 40 || message.trim().length > 4000) {
    return res.status(400).json({ error: 'One or more fields exceed the allowed length.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const cleanPhone = phone.replace(/[^\d+\-\s()]/g, '').trim();
  if (cleanPhone.replace(/\D/g, '').length < 8) {
    return res.status(400).json({ error: 'Please enter a valid contact phone number.' });
  }

  const db = readDb();
  const entry = {
    id: nextId(db),
    project_id: project_id || null,
    project_name: project_name || 'General Enquiry',
    full_name: full_name.trim(),
    email: email.trim(),
    phone: cleanPhone,
    message: message.trim(),
    status: 'New',
    created_at: new Date().toISOString(),
  };
  db.enquiries.unshift(entry);
  await writeDb(db);

  res.status(201).json({
    id: entry.id,
    message: 'Your enquiry has been registered with XLNC Prime Developers.',
  });
});

router.post('/admin/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

  const db = readDb();
  const admin = db.admins.find((a) => a.email === email.trim());
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ error: 'Invalid administrator credentials.' });
  }

  const token = jwt.sign({ id: admin.id, email: admin.email, name: admin.name }, process.env.JWT_SECRET, {
    expiresIn: '12h',
  });
  res.json({ token, admin: { id: admin.id, email: admin.email, name: admin.name } });
});

router.get('/admin/verify', requireAdmin, (req, res) => {
  res.json({ valid: true, admin: req.admin });
});

router.post('/admin/projects', requireAdmin, imageUpload.single('hero_image_file'), verifyUpload, async (req, res) => {
  const { name, location, status, tagline, overview, amenities, hero_image, is_demo } = req.body;
  if (!name?.trim() || !location?.trim()) {
    return res.status(400).json({ error: 'Project name and location are required.' });
  }

  const db = readDb();
  let baseSlug = slugify(name);
  let slug = baseSlug;
  let suffix = 1;
  while (db.projects.some((p) => p.slug === slug)) slug = `${baseSlug}-${suffix++}`;

  const parsedAmenities =
    typeof amenities === 'string' ? JSON.parse(amenities || '[]') : amenities || [];

  const created = {
    id: nextId(db),
    slug,
    name: name.trim(),
    location: location.trim(),
    status: status?.trim() || 'Upcoming Development',
    tagline: tagline?.trim() || '',
    overview: overview?.trim() || '',
    tower_summary: {},
    amenities: parsedAmenities,
    specifications: [],
    floor_plans_data: [],
    location_highlights: [],
    hero_image: req.file ? `/uploads/${req.file.filename}` : hero_image || '',
    brochure_url: '',
    is_demo: is_demo === 'true' || is_demo === true,
    display_order: db.projects.length + 1,
  };

  db.projects.push(created);
  await writeDb(db);
  res.status(201).json(created);
});

router.put('/admin/projects/:id', requireAdmin, imageUpload.single('hero_image_file'), verifyUpload, async (req, res) => {
  const db = readDb();
  const idx = db.projects.findIndex((p) => String(p.id) === String(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Project not found.' });

  const existing = db.projects[idx];
  const { name, location, status, tagline, overview, amenities, hero_image, is_demo } = req.body;

  db.projects[idx] = {
    ...existing,
    name: name?.trim() || existing.name,
    location: location?.trim() || existing.location,
    status: status?.trim() || existing.status,
    tagline: tagline !== undefined ? tagline : existing.tagline,
    overview: overview !== undefined ? overview : existing.overview,
    amenities:
      amenities !== undefined
        ? typeof amenities === 'string'
          ? JSON.parse(amenities || '[]')
          : amenities
        : existing.amenities,
    hero_image: req.file
      ? `/uploads/${req.file.filename}`
      : hero_image !== undefined
      ? hero_image
      : existing.hero_image,
    is_demo: is_demo !== undefined ? is_demo === 'true' || is_demo === true : existing.is_demo,
  };

  await writeDb(db);
  res.json(db.projects[idx]);
});

router.delete('/admin/projects/:id', requireAdmin, async (req, res) => {
  const db = readDb();
  const pid = Number(req.params.id);
  if (!db.projects.some((p) => p.id === pid)) return res.status(404).json({ error: 'Project not found.' });
  db.project_media.filter((m) => m.project_id === pid).forEach((m) => removeUpload(m.file_url));
  db.construction_updates.filter((u) => u.project_id === pid).forEach((u) => (u.media_items || []).forEach((m) => removeUpload(m.url)));
  const project = db.projects.find((p) => p.id === pid);
  removeUpload(project.brochure_url);
  db.projects = db.projects.filter((p) => p.id !== pid);
  db.project_media = db.project_media.filter((m) => m.project_id !== pid);
  db.construction_updates = db.construction_updates.filter((u) => u.project_id !== pid);
  await writeDb(db);
  res.json({ deleted: true });
});

router.post('/admin/projects/:id/media', requireAdmin, imageUpload.single('file'), verifyUpload, async (req, res) => {
  const db = readDb();
  const pid = Number(req.params.id);
  if (!db.projects.some((p) => p.id === pid)) return res.status(404).json({ error: 'Project not found.' });
  if (!req.file) return res.status(400).json({ error: 'Media file is required.' });

  const { category, title, caption } = req.body;
  if (!['exterior', 'interior', 'floorplan'].includes(category)) {
    return res.status(400).json({ error: 'Invalid media category.' });
  }

  const item = {
    id: nextId(db),
    project_id: pid,
    category,
    title: title?.trim() || req.file.originalname,
    caption: caption?.trim() || '',
    file_url: `/uploads/${req.file.filename}`,
    is_demo: false,
  };
  db.project_media.push(item);
  await writeDb(db);
  res.status(201).json(item);
});

router.delete('/admin/media/:mediaId', requireAdmin, async (req, res) => {
  const db = readDb();
  db.project_media.filter((m) => String(m.id) === String(req.params.mediaId)).forEach((m) => removeUpload(m.file_url));
  db.project_media = db.project_media.filter((m) => String(m.id) !== String(req.params.mediaId));
  await writeDb(db);
  res.json({ deleted: true });
});

router.post('/admin/projects/:id/brochure', requireAdmin, brochureUpload.single('brochure'), verifyUpload, async (req, res) => {
  const db = readDb();
  const project = db.projects.find((p) => String(p.id) === String(req.params.id));
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  if (!req.file) return res.status(400).json({ error: 'PDF brochure file is required.' });

  removeUpload(project.brochure_url);
  project.brochure_url = `/uploads/${req.file.filename}`;
  await writeDb(db);
  res.json({ brochure_url: project.brochure_url });
});

router.delete('/admin/projects/:id/brochure', requireAdmin, async (req, res) => {
  const db = readDb();
  const project = db.projects.find((p) => String(p.id) === String(req.params.id));
  if (project) { removeUpload(project.brochure_url); project.brochure_url = ''; }
  await writeDb(db);
  res.json({ removed: true });
});

router.post('/admin/projects/:id/progress', requireAdmin, progressUpload.array('files', 12), verifyUpload, async (req, res) => {
  const db = readDb();
  const pid = Number(req.params.id);
  if (!db.projects.some((p) => p.id === pid)) return res.status(404).json({ error: 'Project not found.' });

  const { milestone_title, update_date, phase_badge, description } = req.body;
  if (!milestone_title?.trim() || !update_date?.trim() || !description?.trim()) {
    return res.status(400).json({ error: 'Milestone title, date, and description are required.' });
  }

  const media_items = (req.files || []).map((f) => ({
    type: f.mimetype.startsWith('video/') ? 'video' : 'image',
    url: `/uploads/${f.filename}`,
    caption: f.originalname,
  }));

  const created = {
    id: nextId(db),
    project_id: pid,
    milestone_title: milestone_title.trim(),
    update_date: update_date.trim(),
    phase_badge: phase_badge?.trim() || 'Site Milestone',
    description: description.trim(),
    media_items,
    is_demo: false,
  };
  db.construction_updates.push(created);
  await writeDb(db);
  res.status(201).json(created);
});

router.delete('/admin/progress/:updateId', requireAdmin, async (req, res) => {
  const db = readDb();
  db.construction_updates.filter((u) => String(u.id) === String(req.params.updateId)).forEach((u) => (u.media_items || []).forEach((m) => removeUpload(m.url)));
  db.construction_updates = db.construction_updates.filter(
    (u) => String(u.id) !== String(req.params.updateId)
  );
  await writeDb(db);
  res.json({ deleted: true });
});

router.put('/admin/progress/:updateId', requireAdmin, async (req, res) => {
  const db = readDb();
  const update = db.construction_updates.find((item) => String(item.id) === String(req.params.updateId));
  if (!update) return res.status(404).json({ error: 'Construction update not found.' });
  const { milestone_title, update_date, phase_badge, description } = req.body;
  if (!milestone_title?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(update_date || '') || !description?.trim()) {
    return res.status(400).json({ error: 'A title, valid date, and description are required.' });
  }
  if (milestone_title.length > 180 || phase_badge?.length > 80 || description.length > 4000) {
    return res.status(400).json({ error: 'One or more fields exceed the allowed length.' });
  }
  update.milestone_title = milestone_title.trim();
  update.update_date = update_date;
  update.phase_badge = phase_badge?.trim() || 'Site Milestone';
  update.description = description.trim();
  await writeDb(db);
  res.json(update);
});

router.get('/admin/enquiries', requireAdmin, (_req, res) => {
  res.json(readDb().enquiries);
});

router.get('/admin/export', requireAdmin, (_req, res) => {
  const { projects, project_media, construction_updates, enquiries, nextId: lastId } = readDb();
  res.setHeader('Content-Disposition', `attachment; filename="xlnc-prime-data-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({ version: 1, exported_at: new Date().toISOString(), state: { nextId: lastId, projects, project_media, construction_updates, enquiries } });
});

router.patch('/admin/enquiries/:id', requireAdmin, async (req, res) => {
  const { status } = req.body;
  if (!['New', 'Contacted', 'Archived'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const db = readDb();
  const enq = db.enquiries.find((e) => String(e.id) === String(req.params.id));
  if (!enq) return res.status(404).json({ error: 'Enquiry not found.' });
  enq.status = status;
  await writeDb(db);
  res.json({ updated: true, status });
});

export default router;
