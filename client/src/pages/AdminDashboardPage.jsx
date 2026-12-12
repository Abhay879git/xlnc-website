import React, { useEffect, useState } from 'react';
import { Lock, LogOut, Plus, Trash2, Upload, Loader2, Building2, Image as ImageIcon, HardHat, Inbox, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { api, downloadAdminBackup, getAuthToken, setAuthToken } from '../services/api';

export default function AdminDashboardPage() {
  const [admin, setAdmin] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('projects');
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedProjectDetail, setSelectedProjectDetail] = useState(null);
  const [selectedProjectVideo, setSelectedProjectVideo] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [homeHeroImage, setHomeHeroImage] = useState('');
  const [homeHeroFile, setHomeHeroFile] = useState(null);
  const [homeHeroVideo, setHomeHeroVideo] = useState('');
  const [homeContent, setHomeContent] = useState({
    hero_eyebrow: '', hero_title: '', hero_description: '', hero_primary_label: '', hero_secondary_label: '',
    company_eyebrow: '', company_title: '', company_description: '', portfolio_eyebrow: '', portfolio_title: '', portfolio_link_label: '',
    contact_eyebrow: '', contact_title: '', contact_description: '', contact_email: '', contact_location: '',
  });
  const [toast, setToast] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editingProgressId, setEditingProgressId] = useState(null);
  const [projectForm, setProjectForm] = useState({
    name: '', location: '', status: 'Upcoming Development', tagline: '', overview: '', amenitiesText: '', hero_image: '', is_demo: false,
    tower_summary: '{}', floor_plans_data: '[]', specifications: '[]', location_highlights: '[]',
  });
  const [heroFile, setHeroFile] = useState(null);
  const [mediaForm, setMediaForm] = useState({ category: 'exterior', title: '', caption: '', file: null });
  const [brochureFile, setBrochureFile] = useState(null);
  const [existingBunnyVideoId, setExistingBunnyVideoId] = useState('');
  const [videoBusy, setVideoBusy] = useState(false);
  const [progressForm, setProgressForm] = useState({
    milestone_title: '', update_date: new Date().toISOString().slice(0, 10), phase_badge: 'Superstructure', description: '', files: [],
  });

  const notify = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 5000);
  };

  useEffect(() => {
    if (!getAuthToken()) { setCheckingAuth(false); return; }
    api.verifyAdmin().then((res) => setAdmin(res.admin)).catch(() => setAuthToken(null)).finally(() => setCheckingAuth(false));
  }, []);

  const loadDashboardData = async () => {
    try {
      const [projs, enqs, prog] = await Promise.all([api.getProjects(), api.getEnquiries(), api.getConstructionProgress('all')]);
      setProjects(projs);
      setEnquiries(enqs);
      setUpdates(prog);
      if (projs.length > 0 && !selectedProjectId) setSelectedProjectId(String(projs[0].id));
    } catch (err) { notify('error', err.message); }
  };

  useEffect(() => { if (admin) loadDashboardData(); }, [admin]);

  useEffect(() => {
    if (admin) api.getHomeSettings().then((settings) => {
      setHomeHeroImage(settings.home_hero_image || '');
      setHomeHeroVideo(settings.home_hero_video || '');
      setHomeContent((current) => ({ ...current, ...(settings.home_content || {}) }));
    }).catch((err) => notify('error', err.message));
  }, [admin]);

  useEffect(() => {
    if (!admin || !selectedProjectId) return;
    const found = projects.find((p) => String(p.id) === String(selectedProjectId));
    if (found) api.getProjectBySlug(found.slug).then(setSelectedProjectDetail).catch(() => {});
  }, [admin, selectedProjectId, projects]);

  const loadSelectedProjectVideo = async () => {
    if (!selectedProjectId) return;
    try { setSelectedProjectVideo(await api.getProjectVideo(selectedProjectId)); }
    catch { setSelectedProjectVideo(null); }
  };

  useEffect(() => { if (admin && selectedProjectId) loadSelectedProjectVideo(); }, [admin, selectedProjectId]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await api.adminLogin(loginForm);
      setAuthToken(res.token);
      setAdmin(res.admin);
    } catch (err) { setLoginError(err.message); } finally { setLoginLoading(false); }
  };

  const handleHomeVideo = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get('video');
    if (!file?.size) return notify('error', 'Choose an MP4 first.');
    if (file.size > 3 * 1024 * 1024) return notify('error', 'Keep the MP4 under 3 MB.');

    setBusy(true);
    try {
      const settings = await api.uploadHomeVideo(data);
      setHomeHeroVideo(settings.home_hero_video);
      form.reset();
      notify('success', 'Homepage background video published.');
    } catch (err) { notify('error', err.message); } finally { setBusy(false); }
  };

  const handleUnpublishHomeVideo = async () => {
    setBusy(true);
    try {
      await api.unpublishHomeVideo();
      setHomeHeroVideo('');
      notify('success', 'The homepage now uses its background image.');
    } catch (err) { notify('error', err.message); } finally { setBusy(false); }
  };

  const handleSaveHomeHero = async (e) => {
    e.preventDefault();
    if (!homeHeroFile) return notify('error', 'Choose a homepage image first.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('hero_image', homeHeroFile);
      const settings = await api.uploadHomeHero(fd);
      setHomeHeroImage(settings.home_hero_image);
      setHomeHeroFile(null);
      notify('success', 'Homepage background image updated.');
    } catch (err) { notify('error', err.message); } finally { setBusy(false); }
  };

  const handleSaveHomeContent = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await api.saveHomeContent(homeContent);
      setHomeContent(result.home_content);
      notify('success', 'Homepage text saved and published.');
    } catch (err) { notify('error', err.message); } finally { setBusy(false); }
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('name', projectForm.name);
      fd.append('location', projectForm.location);
      fd.append('status', projectForm.status);
      fd.append('tagline', projectForm.tagline);
      fd.append('overview', projectForm.overview);
      fd.append('amenities', JSON.stringify(projectForm.amenitiesText.split('\n').map((s) => s.trim()).filter(Boolean)));
      fd.append('tower_summary', projectForm.tower_summary);
      fd.append('floor_plans_data', projectForm.floor_plans_data);
      fd.append('specifications', projectForm.specifications);
      fd.append('location_highlights', projectForm.location_highlights);
      fd.append('hero_image', projectForm.hero_image);
      fd.append('is_demo', String(projectForm.is_demo));
      if (heroFile) fd.append('hero_image_file', heroFile);
      if (editingId) { await api.updateProject(editingId, fd); notify('success', 'Development updated.'); }
      else { await api.createProject(fd); notify('success', 'Development created.'); }
      setEditingId(null);
      setProjectForm({ name: '', location: '', status: 'Upcoming Development', tagline: '', overview: '', amenitiesText: '', hero_image: '', is_demo: false, tower_summary: '{}', floor_plans_data: '[]', specifications: '[]', location_highlights: '[]' });
      setHeroFile(null);
      await loadDashboardData();
    } catch (err) { notify('error', err.message); } finally { setBusy(false); }
  };

  if (checkingAuth) return <div className="min-h-screen flex items-center justify-center bg-obsidian text-gold pt-20"><Loader2 className="w-8 h-8 animate-spin" /></div>;

  if (!admin) {
    return (
      <div className="min-h-screen bg-obsidian flex items-center justify-center px-5 pt-28 pb-16">
        <div className="max-w-md w-full bg-charcoal border border-gold/30 p-8 md:p-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto border border-gold/40 flex items-center justify-center text-gold mb-4"><Lock className="w-5 h-5" /></div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-gold">XLNC Prime Developers</p>
            <h1 className="font-serif text-4xl text-champagne">Administrator Portal</h1>
          </div>
          {loginError && <div className="bg-red-950/50 border border-red-500/40 text-red-200 p-3.5 text-xs">{loginError}</div>}
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="email" autoComplete="username" required value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} placeholder="Administrator email" className="w-full bg-obsidian border border-white/15 px-4 py-3 text-sm text-ivory outline-none focus:border-gold" />
            <input type="password" autoComplete="current-password" required value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} placeholder="Password" className="w-full bg-obsidian border border-white/15 px-4 py-3 text-sm text-ivory outline-none focus:border-gold" />
            <button type="submit" disabled={loginLoading} className="w-full bg-gold hover:bg-champagne text-obsidian font-semibold text-xs uppercase tracking-[0.22em] py-4 flex items-center justify-center gap-2">
              {loginLoading && <Loader2 className="w-4 h-4 animate-spin" />} Sign In
            </button>
          </form>
          <p className="text-[11px] text-center text-muted border-t border-white/10 pt-4">Administrator access is restricted to authorised users.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian pt-32 pb-24">
      <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gold/20 pb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.26em] text-gold">Management Portal</p>
            <h1 className="font-serif text-4xl md:text-5xl text-champagne mt-1">Admin Dashboard</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={async () => { try { await downloadAdminBackup(); notify('success', 'Data backup downloaded. Store it securely.'); } catch (err) { notify('error', err.message); } }} className="self-start inline-flex items-center gap-2 border border-gold/40 text-champagne text-xs uppercase tracking-[0.16em] px-4 py-3">Download Data Backup</button>
            <button onClick={() => { setAuthToken(null); setAdmin(null); }} className="self-start inline-flex items-center gap-2 border border-gold/40 text-champagne text-xs uppercase tracking-[0.2em] px-5 py-3">
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        {toast.text && (
          <div className={`p-4 border text-sm flex items-center gap-3 ${toast.type === 'error' ? 'bg-red-950/60 border-red-500/40 text-red-200' : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'}`}>
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{toast.text}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'homepage', label: 'Homepage', icon: ImageIcon },
            { key: 'projects', label: 'Projects', icon: Building2 },
            { key: 'media', label: 'Photos & Brochures', icon: ImageIcon },
            { key: 'progress', label: 'Construction & Videos', icon: HardHat },
            { key: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: Inbox },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] px-5 py-3.5 border ${activeTab === tab.key ? 'bg-gold text-obsidian border-gold font-semibold' : 'bg-charcoal border-white/10 text-ivory/80'}`}>
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'homepage' && (
          <div className="max-w-5xl space-y-8">
            <form onSubmit={handleSaveHomeHero} className="bg-charcoal border border-gold/25 p-7 space-y-5">
              <div>
                <h2 className="font-serif text-3xl text-champagne">Homepage Hero Image</h2>
                <p className="text-sm text-muted mt-2">Upload the large background image shown at the top of the homepage. Use a wide JPG, PNG, or WebP image (up to 15 MB).</p>
              </div>
              {homeHeroImage && <img src={homeHeroImage} alt="Current homepage hero" className="w-full h-64 object-cover border border-white/10" />}
              <input type="file" accept="image/jpeg,image/png,image/webp" required onChange={(e) => setHomeHeroFile(e.target.files?.[0] || null)} className="w-full text-xs text-muted" />
              {homeHeroFile && <p className="text-xs text-champagne">Selected: {homeHeroFile.name}</p>}
              <button type="submit" disabled={busy || !homeHeroFile} className="bg-gold text-obsidian text-xs uppercase tracking-[0.2em] font-semibold px-8 py-3.5 disabled:opacity-50">{busy ? 'Saving…' : 'Save Homepage Image'}</button>
            </form>

              <form onSubmit={handleHomeVideo} className="bg-charcoal border border-gold/25 p-7 space-y-5">
                <div>
                  <h2 className="font-serif text-3xl text-champagne">Homepage Background Video</h2>
                  <p className="text-sm text-muted mt-2">Choose a wide, 5–10 second MP4 up to 3 MB. It loops silently. The hero image is used when video playback is unavailable.</p>
                </div>
                {homeHeroVideo && <video src={homeHeroVideo} controls muted playsInline preload="metadata" aria-label="Current homepage background video" className="w-full h-64 object-cover border border-white/10" />}
                <label className="block text-sm text-champagne">
                  Background video (MP4)
                  <input name="video" type="file" accept="video/mp4,.mp4" required className="mt-2 block w-full text-xs text-muted" />
                </label>
                <div className="flex flex-wrap gap-3">
                  <button type="submit" disabled={busy} className="bg-gold text-obsidian text-xs uppercase tracking-[0.2em] font-semibold px-6 py-3.5 disabled:opacity-50">Publish Video</button>
                  {homeHeroVideo && <button type="button" onClick={handleUnpublishHomeVideo} disabled={busy} className="border border-gold/45 text-champagne text-xs uppercase tracking-[0.2em] px-6 py-3.5 disabled:opacity-50">Use Image Instead</button>}
                </div>
              </form>

              <form onSubmit={handleSaveHomeContent} className="bg-charcoal border border-gold/25 p-7 space-y-7">
              <div>
                <h2 className="font-serif text-3xl text-champagne">Homepage Content</h2>
                <p className="text-sm text-muted mt-2">Edit the text shown on the home page. Changes appear on the live site after you save. Use the Projects tab to change development names, photos, and descriptions.</p>
              </div>
              {[
                { title: 'Top banner', fields: [['hero_eyebrow', 'Small label'], ['hero_title', 'Main heading'], ['hero_description', 'Intro paragraph', true], ['hero_primary_label', 'Main button text'], ['hero_secondary_label', 'Second button text']] },
                { title: 'Company introduction', fields: [['company_eyebrow', 'Small label'], ['company_title', 'Section heading'], ['company_description', 'Company paragraph', true]] },
                { title: 'Featured developments', fields: [['portfolio_eyebrow', 'Small label'], ['portfolio_title', 'Section heading'], ['portfolio_link_label', 'Portfolio link text']] },
                { title: 'Enquiry section', fields: [['contact_eyebrow', 'Small label'], ['contact_title', 'Section heading'], ['contact_description', 'Intro paragraph', true], ['contact_email', 'Contact email'], ['contact_location', 'Office / site location']] },
              ].map((group) => (
                <section key={group.title} className="space-y-4 border-t border-white/10 pt-5">
                  <h3 className="text-xs uppercase tracking-[0.2em] text-gold">{group.title}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {group.fields.map(([key, label, multiline]) => (
                      <label key={key} className={`block space-y-2 text-xs text-muted ${multiline ? 'md:col-span-2' : ''}`}>
                        <span>{label}</span>
                        {multiline ? <textarea rows={3} maxLength={1200} value={homeContent[key] || ''} onChange={(e) => setHomeContent({ ...homeContent, [key]: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" /> : <input type="text" maxLength={180} value={homeContent[key] || ''} onChange={(e) => setHomeContent({ ...homeContent, [key]: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />}
                      </label>
                    ))}
                  </div>
                </section>
              ))}
              <button type="submit" disabled={busy} className="bg-gold text-obsidian text-xs uppercase tracking-[0.2em] font-semibold px-8 py-3.5 disabled:opacity-50">{busy ? 'Saving…' : 'Save Homepage Text'}</button>
            </form>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <form onSubmit={handleSaveProject} className="lg:col-span-6 bg-charcoal border border-white/10 p-7 space-y-4">
              <h2 className="font-serif text-3xl text-champagne">{editingId ? 'Edit Development' : 'Add Development'}</h2>
              <input type="text" required placeholder="Project Name" value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <input type="text" required placeholder="Location" value={projectForm.location} onChange={(e) => setProjectForm({ ...projectForm, location: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <input type="text" placeholder="Status" value={projectForm.status} onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <input type="text" placeholder="Tagline" value={projectForm.tagline} onChange={(e) => setProjectForm({ ...projectForm, tagline: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <textarea rows={3} placeholder="Overview" value={projectForm.overview} onChange={(e) => setProjectForm({ ...projectForm, overview: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <textarea rows={3} placeholder="Amenities (one per line)" value={projectForm.amenitiesText} onChange={(e) => setProjectForm({ ...projectForm, amenitiesText: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <section className="space-y-3 border-t border-white/10 pt-5">
                <div><h3 className="font-serif text-2xl text-champagne">Quick Facts</h3><p className="text-xs text-muted mt-1">These appear in the strip under the project banner: structure, commercial podium, parking, and configurations.</p></div>
                <textarea aria-label="Quick facts data" rows={6} value={projectForm.tower_summary} onChange={(e) => setProjectForm({ ...projectForm, tower_summary: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-xs font-mono text-ivory" />
                <p className="text-[11px] text-muted">Edit the values in JSON format, for example: {'{ "elevation": "Ground + 23 storeys", "commercial": "G + 2 retail", "parking": "40 automated bays", "configurations": "2 BHK and 2.5 BHK" }'}</p>
              </section>
              <section className="space-y-3 border-t border-white/10 pt-5">
                <div><h3 className="font-serif text-2xl text-champagne">Floor Plans &amp; Room Dimensions</h3><p className="text-xs text-muted mt-1">Controls the Spatial Schedules cards, including each plan, carpet area, rooms, dimensions, and area.</p></div>
                <textarea aria-label="Floor plans and room dimensions data" rows={12} value={projectForm.floor_plans_data} onChange={(e) => setProjectForm({ ...projectForm, floor_plans_data: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-xs font-mono text-ivory" />
                <p className="text-[11px] text-muted">Use a JSON list. Each item has name, carpetArea, and rooms; each room has label, dimensions, and area. Enter [] to hide this section.</p>
              </section>
              <section className="space-y-3 border-t border-white/10 pt-5">
                <div><h3 className="font-serif text-2xl text-champagne">Material &amp; Engineering Specifications</h3><p className="text-xs text-muted mt-1">Controls the cards under Interior &amp; Engineering Specifications.</p></div>
                <textarea aria-label="Material and engineering specifications data" rows={12} value={projectForm.specifications} onChange={(e) => setProjectForm({ ...projectForm, specifications: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-xs font-mono text-ivory" />
                <p className="text-[11px] text-muted">Use a JSON list. Each item has category and items (a list of specification lines). Enter [] to hide this section.</p>
              </section>
              <section className="space-y-3 border-t border-white/10 pt-5">
                <div><h3 className="font-serif text-2xl text-champagne">Nearby Places &amp; Travel Times</h3><p className="text-xs text-muted mt-1">Controls the Location &amp; Landmarks cards.</p></div>
                <textarea aria-label="Nearby places and travel times data" rows={10} value={projectForm.location_highlights} onChange={(e) => setProjectForm({ ...projectForm, location_highlights: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-xs font-mono text-ivory" />
                <p className="text-[11px] text-muted">Use a JSON list with label and detail for each item, such as {'[{ "label": "Railway Station", "detail": "10 mins" }]'}.</p>
              </section>
              <input type="file" accept="image/*" onChange={(e) => setHeroFile(e.target.files?.[0] || null)} className="w-full text-xs text-muted" />
              <button type="submit" disabled={busy} className="w-full bg-gold text-obsidian text-xs uppercase tracking-[0.2em] font-semibold py-3.5 flex items-center justify-center gap-2"><Plus className="w-4 h-4" />{editingId ? 'Save Changes' : 'Create Project'}</button>
            </form>
            <div className="lg:col-span-6 space-y-4">
              {projects.map((p) => (
                <div key={p.id} className="bg-charcoal border border-white/10 p-5 flex items-center justify-between gap-4">
                  <div><h3 className="font-serif text-2xl text-ivory">{p.name}</h3><p className="text-xs text-gold">{p.location}</p></div>
                  <div className="flex gap-2">
                    <button onClick={() => { setEditingId(p.id); setProjectForm({ name: p.name, location: p.location, status: p.status, tagline: p.tagline, overview: p.overview, amenitiesText: (p.amenities || []).join('\n'), hero_image: p.hero_image || '', is_demo: Boolean(p.is_demo), tower_summary: JSON.stringify(p.tower_summary || {}, null, 2), floor_plans_data: JSON.stringify(p.floor_plans_data || [], null, 2), specifications: JSON.stringify(p.specifications || [], null, 2), location_highlights: JSON.stringify(p.location_highlights || [], null, 2) }); }} className="text-xs border border-gold/40 text-champagne px-4 py-2">Edit</button>
                    <button onClick={async () => { await api.deleteProject(p.id); loadDashboardData(); }} className="p-2 border border-red-500/40 text-red-300"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'media' && (
          <div className="space-y-8">
            <select value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} className="bg-charcoal border border-white/15 px-4 py-3 text-sm text-ivory">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <section className="bg-charcoal border border-gold/25 p-7 space-y-4">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div><h3 className="font-serif text-3xl text-champagne">Project Promotional Video</h3><p className="text-sm text-muted mt-2">Paste the Bunny Stream Video ID after uploading the video in Bunny.</p></div>
                {(selectedProjectVideo?.video || selectedProjectVideo?.pending) && <button type="button" disabled={videoBusy} onClick={async () => { try { await api.deleteProjectVideo(selectedProjectId); notify('success', 'Project video removed.'); await Promise.all([loadDashboardData(), loadSelectedProjectVideo()]); } catch (err) { notify('error', err.message); } }} className="text-xs text-red-300 underline disabled:opacity-50">Remove project video</button>}
              </div>
              {selectedProjectVideo?.video ? <div className="border border-white/10 p-4 text-sm text-ivory/80">Current video: <span className="text-champagne">{selectedProjectVideo.video.title}</span><span className="ml-3 text-xs text-gold">Connected from Bunny Stream</span></div> : selectedProjectVideo?.pending ? <div className="border border-amber-500/30 p-4 text-sm text-ivory/80">An old unfinished upload is saved for this project. Remove it before connecting the hosted video.</div> : <p className="text-xs text-muted">No promotional video is set for this project.</p>}
              <div className="border border-white/10 p-4 space-y-3">
                <div>
                  <h4 className="text-lg text-champagne">Connect an Existing Bunny Video</h4>
                  <p className="text-xs text-muted mt-1">Paste the Video ID from this site’s Bunny Stream library. The server checks that the video exists in the configured library before connecting it.</p>
                </div>
                <input type="text" aria-label="Existing Bunny video ID" placeholder="Bunny Video ID (GUID)" value={existingBunnyVideoId} onChange={(e) => setExistingBunnyVideoId(e.target.value)} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
                <button type="button" disabled={videoBusy || !existingBunnyVideoId.trim() || !selectedProjectId} onClick={async () => { setVideoBusy(true); try { await api.linkProjectVideo(selectedProjectId, existingBunnyVideoId.trim()); setExistingBunnyVideoId(''); notify('success', 'Existing Bunny video connected to this project.'); await Promise.all([loadDashboardData(), loadSelectedProjectVideo()]); } catch (err) { notify('error', err.message); } finally { setVideoBusy(false); } }} className="w-full md:w-auto border border-gold/50 text-champagne text-xs uppercase tracking-[0.2em] font-semibold px-8 py-3.5 disabled:opacity-50">{videoBusy ? 'Checking video…' : 'Connect Existing Video'}</button>
              </div>
            </section>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <form onSubmit={async (e) => { e.preventDefault(); const fd = new FormData(); fd.append('category', mediaForm.category); fd.append('title', mediaForm.title); fd.append('caption', mediaForm.caption); fd.append('file', mediaForm.file); await api.uploadProjectMedia(selectedProjectId, fd); notify('success', 'Photo uploaded.'); loadDashboardData(); }} className="bg-charcoal border border-white/10 p-7 space-y-4">
                <h3 className="font-serif text-3xl text-champagne">Upload Photograph</h3>
                <select value={mediaForm.category} onChange={(e) => setMediaForm({ ...mediaForm, category: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory">
                  <option value="exterior">Exterior Render</option>
                  <option value="interior">Interior Gallery</option>
                  <option value="floorplan">Floor Plan Visual</option>
                </select>
                <input type="text" placeholder="Title" value={mediaForm.title} onChange={(e) => setMediaForm({ ...mediaForm, title: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
                <input type="file" accept="image/*" required onChange={(e) => setMediaForm({ ...mediaForm, file: e.target.files?.[0] || null })} className="w-full text-xs text-muted" />
                <button type="submit" className="w-full bg-gold text-obsidian text-xs uppercase tracking-[0.2em] font-semibold py-3.5 flex items-center justify-center gap-2"><Upload className="w-4 h-4" /> Upload Photo</button>
              </form>
              <form onSubmit={async (e) => { e.preventDefault(); const fd = new FormData(); fd.append('brochure', brochureFile); await api.uploadBrochure(selectedProjectId, fd); notify('success', 'Brochure PDF published.'); loadDashboardData(); }} className="bg-charcoal border border-white/10 p-7 space-y-4">
                <h3 className="font-serif text-3xl text-champagne">Upload Brochure PDF</h3>
                {selectedProjectDetail?.brochure_url && <div className="flex items-center justify-between gap-3 text-xs text-champagne"><a href={selectedProjectDetail.brochure_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 underline"><FileText className="w-4 h-4" /> View current brochure</a><button type="button" onClick={async () => { await api.deleteBrochure(selectedProjectId); notify('success', 'Brochure removed.'); loadDashboardData(); }} className="text-red-300 underline">Remove</button></div>}
                <input type="file" accept="application/pdf" required onChange={(e) => setBrochureFile(e.target.files?.[0] || null)} className="w-full text-xs text-muted" />
                <button type="submit" className="w-full bg-gold text-obsidian text-xs uppercase tracking-[0.2em] font-semibold py-3.5">Publish Brochure PDF</button>
              </form>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {(selectedProjectDetail?.media || []).map((m) => (
                <div key={m.id} className="bg-charcoal border border-white/10 overflow-hidden">
                  <img src={m.file_url} alt={m.title} className="w-full h-44 object-cover" />
                  <div className="p-4 flex justify-between items-center">
                    <div><span className="text-[10px] uppercase text-gold">{m.category}</span><p className="text-sm text-ivory">{m.title}</p></div>
                    <button onClick={async () => { await api.deleteMedia(m.id); loadDashboardData(); }} className="text-red-300"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <form onSubmit={async (e) => { e.preventDefault(); if (editingProgressId) { await api.updateProgressUpdate(editingProgressId, progressForm); notify('success', 'Construction update saved.'); setEditingProgressId(null); setProgressForm({ milestone_title: '', update_date: new Date().toISOString().slice(0, 10), phase_badge: 'Superstructure', description: '', files: [] }); } else { const fd = new FormData(); fd.append('milestone_title', progressForm.milestone_title); fd.append('update_date', progressForm.update_date); fd.append('phase_badge', progressForm.phase_badge); fd.append('description', progressForm.description); Array.from(progressForm.files || []).forEach((f) => fd.append('files', f)); await api.publishProgressUpdate(selectedProjectId, fd); notify('success', 'Construction update published.'); } loadDashboardData(); }} className="lg:col-span-5 bg-charcoal border border-white/10 p-7 space-y-4">
              <h2 className="font-serif text-3xl text-champagne">{editingProgressId ? 'Edit Construction Update' : 'Publish Construction Update'}</h2>
              <select value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory">
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input type="text" required placeholder="Milestone Title" value={progressForm.milestone_title} onChange={(e) => setProgressForm({ ...progressForm, milestone_title: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <input type="date" required value={progressForm.update_date} onChange={(e) => setProgressForm({ ...progressForm, update_date: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <input type="text" placeholder="Phase Badge" value={progressForm.phase_badge} onChange={(e) => setProgressForm({ ...progressForm, phase_badge: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              <textarea rows={4} required placeholder="Progress Description" value={progressForm.description} onChange={(e) => setProgressForm({ ...progressForm, description: e.target.value })} className="w-full bg-obsidian border border-white/15 px-3.5 py-2.5 text-sm text-ivory" />
              {!editingProgressId && <input type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime" onChange={(e) => setProgressForm({ ...progressForm, files: e.target.files })} className="w-full text-xs text-muted" />}
              <button type="submit" className="w-full bg-gold text-obsidian text-xs uppercase tracking-[0.2em] font-semibold py-3.5">{editingProgressId ? 'Save Site Update' : 'Publish Site Update'}</button>
              {editingProgressId && <button type="button" onClick={() => { setEditingProgressId(null); setProgressForm({ milestone_title: '', update_date: new Date().toISOString().slice(0, 10), phase_badge: 'Superstructure', description: '', files: [] }); }} className="w-full border border-white/20 text-ivory text-xs uppercase tracking-[0.2em] py-3">Cancel Edit</button>}
            </form>
            <div className="lg:col-span-7 space-y-4">
              {updates.map((u) => (
                <div key={u.id} className="bg-charcoal border border-white/10 p-5 flex justify-between gap-4">
                  <div><p className="text-xs text-gold">{u.project_name} · {u.update_date}</p><h4 className="font-serif text-2xl text-ivory">{u.milestone_title}</h4><p className="text-xs text-ivory/75 mt-1">{u.description}</p></div>
                  <div className="flex items-start gap-3"><button aria-label={`Edit ${u.milestone_title}`} onClick={() => { setEditingProgressId(u.id); setSelectedProjectId(String(u.project_id)); setProgressForm({ milestone_title: u.milestone_title, update_date: u.update_date, phase_badge: u.phase_badge || '', description: u.description, files: [] }); }} className="text-champagne text-xs underline">Edit</button><button aria-label={`Delete ${u.milestone_title}`} onClick={async () => { await api.deleteProgressUpdate(u.id); loadDashboardData(); }} className="text-red-300"><Trash2 className="w-4 h-4" /></button></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'enquiries' && (
          <div className="space-y-4">
            {enquiries.length === 0 ? <div className="bg-charcoal border border-white/10 p-10 text-center text-muted text-sm">No enquiries yet.</div> : enquiries.map((enq) => (
              <div key={enq.id} className="bg-charcoal border border-white/10 p-6 flex flex-col md:flex-row justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3"><span className="font-serif text-2xl text-ivory">{enq.full_name}</span><span className="text-[11px] border border-gold/30 text-gold px-2.5 py-0.5">{enq.project_name}</span></div>
                  <p className="text-xs text-champagne/80 mt-1">{enq.email} · {enq.phone}</p>
                  <p className="text-sm text-ivory/80 mt-2">{enq.message}</p>
                </div>
                <select value={enq.status} onChange={async (e) => { await api.updateEnquiryStatus(enq.id, e.target.value); loadDashboardData(); }} className="self-start bg-obsidian border border-gold/35 px-4 py-2 text-xs text-champagne">
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
