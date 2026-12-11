import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomUUID, createHash } from 'crypto';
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

function parseProjectSections(body, existing = {}) {
  const fields = {
    tower_summary: {},
    floor_plans_data: [],
    specifications: [],
    location_highlights: [],
  };
  for (const [key, fallback] of Object.entries(fields)) {
    if (body[key] === undefined) {
      fields[key] = existing[key] ?? fallback;
      continue;
    }
    if (typeof body[key] !== 'string' || body[key].length > 60000) {
      return { error: `${key.replaceAll('_', ' ')} must be valid JSON under 60,000 characters.` };
    }
    try { fields[key] = JSON.parse(body[key]); }
    catch { return { error: `${key.replaceAll('_', ' ')} contains invalid JSON. Check the brackets and commas.` }; }
  }

  const summary = fields.tower_summary;
  if (!summary || typeof summary !== 'object' || Array.isArray(summary) || Object.values(summary).some((value) => typeof value !== 'string')) {
    return { error: 'Quick Facts must be a JSON object with text values.' };
  }
  if (!Array.isArray(fields.floor_plans_data) || fields.floor_plans_data.some((plan) => !plan || typeof plan.name !== 'string' || typeof plan.carpetArea !== 'string' || !Array.isArray(plan.rooms) || plan.rooms.some((room) => !room || typeof room.label !== 'string' || typeof room.dimensions !== 'string' || typeof room.area !== 'string'))) {
    return { error: 'Floor Plans must be a JSON list with name, carpetArea, and rooms containing label, dimensions, and area.' };
  }
  if (!Array.isArray(fields.specifications) || fields.specifications.some((spec) => !spec || typeof spec.category !== 'string' || !Array.isArray(spec.items) || spec.items.some((item) => typeof item !== 'string'))) {
    return { error: 'Specifications must be a JSON list with category and a list of text items.' };
  }
  if (!Array.isArray(fields.location_highlights) || fields.location_highlights.some((item) => !item || typeof item.label !== 'string' || typeof item.detail !== 'string')) {
    return { error: 'Nearby Places must be a JSON list with label and detail text.' };
  }
  return { sections: fields };
}

function getBunnyConfig() {
  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID?.trim();
  const apiKey = process.env.BUNNY_STREAM_API_KEY?.trim();
  if (!libraryId || !apiKey) {
    const error = new Error('Video uploads are not configured yet.');
    error.status = 503;
    throw error;
  }
  return { libraryId, apiKey };
}

function signBunnyUpload(libraryId, apiKey, videoId) {
  const expirationTime = Math.floor(Date.now() / 1000) + 24 * 60 * 60;
  const signature = createHash('sha256')
    .update(`${libraryId}${apiKey}${expirationTime}${videoId}`)
    .digest('hex');
  return { expirationTime, signature };
}

async function bunnyRequest(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const error = new Error(`Video service request failed (${response.status}).`);
    error.status = response.status === 404 ? 404 : 502;
    throw error;
  }
  return response.status === 204 ? null : response.json().catch(() => ({}));
}

router.get('/projects', (_req, res) => {
  const db = readDb();
  const sorted = db.projects
    .map(({ hero_video_pending: _pendingVideo, ...project }) => project)
    .sort((a, b) => (a.display_order || 99) - (b.display_order || 99));
  res.json(sorted);
});

router.get('/home-settings', (_req, res) => {
  const { home_hero_image, home_content } = readDb().site_settings || {};
  res.json({ home_hero_image: home_hero_image || '', home_content: home_content || {} });
});

router.put('/admin/home-settings/content', requireAdmin, async (req, res) => {
  const submitted = req.body?.home_content;
  if (!submitted || typeof submitted !== 'object' || Array.isArray(submitted)) {
    return res.status(400).json({ error: 'Homepage content is required.' });
  }

  const current = readDb();
  const homeContent = { ...current.site_settings.home_content };
  const allowedFields = Object.keys(homeContent);
  for (const key of allowedFields) {
    const value = submitted[key];
    if (typeof value !== 'string') return res.status(400).json({ error: `Enter valid text for ${key.replaceAll('_', ' ')}.` });
    const maxLength = key.endsWith('_description') ? 1200 : 180;
    if (value.trim().length > maxLength) return res.status(400).json({ error: `${key.replaceAll('_', ' ')} must be ${maxLength} characters or fewer.` });
    homeContent[key] = value.trim() || homeContent[key];
  }

  current.site_settings = { ...current.site_settings, home_content: homeContent };
  await writeDb(current);
  res.json({ home_content: homeContent });
});

router.post('/admin/home-settings/hero', requireAdmin, imageUpload.single('hero_image'), verifyUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a homepage image to upload.' });
  const db = readDb();
  const previousImage = db.site_settings?.home_hero_image;
  const imageUrl = `/uploads/${req.file.filename}`;
  db.site_settings = { ...db.site_settings, home_hero_image: imageUrl };
  try {
    await writeDb(db);
  } catch (error) {
    fs.promises.unlink(req.file.path).catch(() => {});
    throw error;
  }
  removeUpload(previousImage);
  res.json({ home_hero_image: imageUrl });
});

router.get('/projects/:slug', (req, res) => {
  const db = readDb();
  const project = db.projects.find((p) => p.slug === req.params.slug);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const media = db.project_media.filter((m) => m.project_id === project.id).reverse();
  const updates = db.construction_updates
    .filter((u) => u.project_id === project.id)
    .sort((a, b) => b.update_date.localeCompare(a.update_date));

  const { hero_video_pending: _pendingVideo, ...publicProject } = project;
  res.json({ ...publicProject, media, construction_updates: updates });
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
  const parsedSections = parseProjectSections(req.body);
  if (parsedSections.error) return res.status(400).json({ error: parsedSections.error });

  const created = {
    id: nextId(db),
    slug,
    name: name.trim(),
    location: location.trim(),
    status: status?.trim() || 'Upcoming Development',
    tagline: tagline?.trim() || '',
    overview: overview?.trim() || '',
    tower_summary: parsedSections.sections.tower_summary,
    amenities: parsedAmenities,
    specifications: parsedSections.sections.specifications,
    floor_plans_data: parsedSections.sections.floor_plans_data,
    location_highlights: parsedSections.sections.location_highlights,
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
  const parsedSections = parseProjectSections(req.body, existing);
  if (parsedSections.error) return res.status(400).json({ error: parsedSections.error });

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
    ...parsedSections.sections,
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
  const videoIds = [...new Set([project.hero_video?.video_id, project.hero_video_pending?.video_id].filter(Boolean))];
  if (videoIds.length) {
    try {
      const { libraryId, apiKey } = getBunnyConfig();
      for (const videoId of videoIds) {
        try {
          await bunnyRequest(`https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`, {
            method: 'DELETE', headers: { AccessKey: apiKey, Accept: 'application/json' },
          });
        } catch (error) { if (error.status !== 404) throw error; }
      }
    } catch (error) {
      if (error.status !== 404) return res.status(error.status || 502).json({ error: 'Could not remove the project video from video hosting.' });
    }
  }
  removeUpload(project.brochure_url);
  db.projects = db.projects.filter((p) => p.id !== pid);
  db.project_media = db.project_media.filter((m) => m.project_id !== pid);
  db.construction_updates = db.construction_updates.filter((u) => u.project_id !== pid);
  await writeDb(db);
  res.json({ deleted: true });
});

router.post('/admin/projects/:id/video-upload', requireAdmin, async (req, res) => {
  const db = readDb();
  const project = db.projects.find((p) => String(p.id) === String(req.params.id));
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const { title, fileName, mimeType, sizeBytes } = req.body || {};
  const allowedVideoTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
  if (!title?.trim() || title.trim().length > 180 || !fileName?.trim() || fileName.length > 240) {
    return res.status(400).json({ error: 'A video title and valid filename are required.' });
  }
  if (!allowedVideoTypes.includes(mimeType)) return res.status(400).json({ error: 'Choose an MP4, WebM, or MOV video.' });
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > 5 * 1024 * 1024 * 1024) {
    return res.status(400).json({ error: 'The video must be smaller than 5 GB.' });
  }
  if (project.hero_video_pending) return res.status(409).json({ error: 'This project already has an unfinished video upload. Resume it or remove it first.' });

  try {
    const { libraryId, apiKey } = getBunnyConfig();
    const created = await bunnyRequest(`https://video.bunnycdn.com/library/${libraryId}/videos`, {
      method: 'POST',
      headers: { AccessKey: apiKey, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.trim() }),
    });
    if (!created?.guid) throw new Error('Video service did not return a video ID.');

    const now = new Date().toISOString();
    project.hero_video_pending = { video_id: created.guid, title: title.trim(), file_name: fileName.trim(), created_at: now };
    await writeDb(db);
    const { expirationTime, signature } = signBunnyUpload(libraryId, apiKey, created.guid);
    res.status(201).json({ videoId: created.guid, libraryId, expirationTime, signature });
  } catch (error) {
    console.error('Bunny video upload setup failed:', error.message);
    res.status(error.status || 502).json({ error: error.status === 503 ? error.message : 'Could not prepare the video upload. Check the video service configuration and try again.' });
  }
});

router.get('/admin/projects/:id/video', requireAdmin, (req, res) => {
  const project = readDb().projects.find((p) => String(p.id) === String(req.params.id));
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  res.json({ video: project.hero_video || null, pending: project.hero_video_pending || null });
});

router.post('/admin/projects/:id/video/link', requireAdmin, async (req, res) => {
  const db = readDb();
  const project = db.projects.find((p) => String(p.id) === String(req.params.id));
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const videoId = String(req.body?.videoId || '').trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(videoId)) {
    return res.status(400).json({ error: 'Enter a valid Bunny Video ID.' });
  }

  const alreadyLinked = db.projects.find((item) => item.id !== project.id && item.hero_video?.video_id === videoId);
  if (alreadyLinked) return res.status(409).json({ error: `This video is already connected to ${alreadyLinked.name}.` });

  try {
    const { libraryId, apiKey } = getBunnyConfig();
    const bunnyVideo = await bunnyRequest(`https://video.bunnycdn.com/library/${libraryId}/videos/${encodeURIComponent(videoId)}`, {
      headers: { AccessKey: apiKey, Accept: 'application/json' },
    });
    if (bunnyVideo?.guid !== videoId) return res.status(404).json({ error: 'That video was not found in the configured Bunny Stream library.' });

    project.hero_video = {
      provider: 'bunny',
      library_id: libraryId,
      video_id: videoId,
      title: String(bunnyVideo.title || `${project.name} Project Film`).trim(),
      status: 'processing',
      updated_at: new Date().toISOString(),
    };
    // Clear the stale pointer from any failed Admin upload. Keep its Bunny object untouched.
    delete project.hero_video_pending;
    await writeDb(db);
    res.json({ video: project.hero_video });
  } catch (error) {
    console.error('Could not connect existing Bunny video:', error.message);
    res.status(error.status || 502).json({ error: error.status === 404 ? 'That video was not found in the configured Bunny Stream library.' : 'Could not verify this Bunny video. Check the Video ID and try again.' });
  }
});

router.post('/admin/projects/:id/video-upload/:videoId/credentials', requireAdmin, (req, res) => {
  const project = readDb().projects.find((p) => String(p.id) === String(req.params.id));
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  if (project.hero_video_pending?.video_id !== req.params.videoId) return res.status(404).json({ error: 'No matching unfinished upload was found for this project.' });
  try {
    const { libraryId, apiKey } = getBunnyConfig();
    const { expirationTime, signature } = signBunnyUpload(libraryId, apiKey, req.params.videoId);
    res.json({ videoId: req.params.videoId, libraryId, expirationTime, signature });
  } catch (error) {
    res.status(error.status || 503).json({ error: error.message });
  }
});

router.post('/admin/projects/:id/video-upload/:videoId/complete', requireAdmin, async (req, res) => {
  const db = readDb();
  const project = db.projects.find((p) => String(p.id) === String(req.params.id));
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const pending = project.hero_video_pending;
  if (!pending || pending.video_id !== req.params.videoId) return res.status(404).json({ error: 'No matching unfinished upload was found for this project.' });

  const previousVideo = project.hero_video;
  let libraryId;
  try { ({ libraryId } = getBunnyConfig()); }
  catch (error) { return res.status(error.status || 503).json({ error: error.message }); }
  project.hero_video = {
    provider: 'bunny',
    library_id: libraryId,
    video_id: pending.video_id,
    title: pending.title,
    status: 'processing',
    updated_at: new Date().toISOString(),
  };
  delete project.hero_video_pending;
  await writeDb(db);

  if (previousVideo?.video_id && previousVideo.video_id !== pending.video_id) {
    const { apiKey } = getBunnyConfig();
    bunnyRequest(`https://video.bunnycdn.com/library/${libraryId}/videos/${previousVideo.video_id}`, {
      method: 'DELETE', headers: { AccessKey: apiKey, Accept: 'application/json' },
    }).catch((error) => console.error('Could not remove replaced Bunny video:', error.message));
  }
  res.json({ video: project.hero_video });
});

router.delete('/admin/projects/:id/video', requireAdmin, async (req, res) => {
  const db = readDb();
  const project = db.projects.find((p) => String(p.id) === String(req.params.id));
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  try {
    const { libraryId, apiKey } = getBunnyConfig();
    const toDelete = [project.hero_video?.video_id, project.hero_video_pending?.video_id].filter(Boolean);
    for (const videoId of toDelete) {
      try {
        await bunnyRequest(`https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`, {
          method: 'DELETE', headers: { AccessKey: apiKey, Accept: 'application/json' },
        });
      } catch (error) { if (error.status !== 404) throw error; }
    }
    delete project.hero_video;
    delete project.hero_video_pending;
    await writeDb(db);
    res.json({ removed: true });
  } catch (error) {
    console.error('Bunny video removal failed:', error.message);
    res.status(error.status || 502).json({ error: 'Could not remove this video. Please try again.' });
  }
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
