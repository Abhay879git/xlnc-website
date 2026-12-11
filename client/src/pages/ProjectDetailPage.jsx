import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Download, Check, Loader2, AlertCircle, Calendar, Building, Layers, Clock, Expand } from 'lucide-react';
import { api } from '../services/api';
import Reveal from '../components/Reveal';
import EnquiryForm from '../components/EnquiryForm';
import MediaLightbox from '../components/MediaLightbox';

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeGalleryTab, setActiveGalleryTab] = useState('exterior');
  const [lightboxItem, setLightboxItem] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.getProjectBySlug(slug).then(setProject).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-obsidian text-gold pt-24"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-obsidian text-center px-6 pt-24 space-y-5">
        <AlertCircle className="w-10 h-10 text-gold" />
        <h1 className="font-serif text-4xl text-champagne">Development Not Found</h1>
        <Link to="/projects" className="border border-gold/40 text-champagne text-xs uppercase tracking-[0.2em] px-6 py-3">Return to Developments</Link>
      </div>
    );
  }

  const galleryMedia = (project.media || []).filter((m) => m.category === activeGalleryTab);
  const summary = project.tower_summary || {};

  return (
    <div className="bg-obsidian min-h-screen">
      <section className="relative min-h-[76vh] flex items-end pb-16 pt-36 overflow-hidden">
        {project.hero_image && <img src={project.hero_image} alt={project.name} className="absolute inset-0 w-full h-full object-cover opacity-55" />}
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/70 to-obsidian/45" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 md:px-10 w-full space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] uppercase tracking-[0.22em] bg-obsidian/80 border border-gold/40 text-champagne px-3.5 py-1.5">{project.status}</span>
            {project.is_demo && <span className="text-[11px] uppercase tracking-[0.18em] bg-obsidian/80 border border-white/20 text-gold px-3.5 py-1.5">Demonstration Content</span>}
          </div>
          <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl text-ivory">{project.name}</h1>
          <span className="inline-flex items-center gap-2 text-sm text-champagne/90"><MapPin className="w-4 h-4 text-gold" />{project.location}</span>
          <p className="max-w-3xl text-base md:text-lg text-ivory/80 font-light">{project.tagline}</p>
          <div className="flex flex-wrap gap-4 pt-2">
            {project.brochure_url ? (
              <a href={project.brochure_url} download target="_blank" rel="noreferrer" className="inline-flex items-center gap-2.5 bg-gold hover:bg-champagne text-obsidian text-xs uppercase tracking-[0.2em] font-semibold px-7 py-4">
                <Download className="w-4 h-4" /> Download Official Brochure (PDF)
              </a>
            ) : (
              <span className="inline-flex items-center gap-2.5 border border-white/20 text-muted text-xs uppercase tracking-[0.2em] px-6 py-4">
                Brochure Upload Available in Admin
              </span>
            )}
            <a href="#enquire" className="inline-flex items-center gap-2.5 border border-gold/45 hover:border-champagne text-champagne text-xs uppercase tracking-[0.2em] px-7 py-4">Enquire Now</a>
          </div>
        </div>
      </section>

      {project.hero_video?.video_id && project.hero_video?.library_id && (
        <section className="py-16 md:py-20 bg-charcoal border-b border-white/10">
          <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-6">
            <div><p className="text-xs uppercase tracking-[0.28em] text-gold">Project Film</p><h2 className="font-serif text-4xl text-champagne mt-2">{project.hero_video.title || `${project.name} Project Film`}</h2></div>
            <div className="aspect-video overflow-hidden border border-gold/20 bg-obsidian">
              <iframe title={project.hero_video.title || `${project.name} Project Film`} src={`https://iframe.mediadelivery.net/embed/${encodeURIComponent(project.hero_video.library_id)}/${encodeURIComponent(project.hero_video.video_id)}`} loading="lazy" className="w-full h-full" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;" allowFullScreen />
            </div>
          </div>
        </section>
      )}

      {Object.keys(summary).length > 0 && (
        <section className="bg-charcoal border-y border-gold/20 py-10">
          <div className="max-w-7xl mx-auto px-5 md:px-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {summary.elevation && <div className="space-y-1.5"><span className="text-[10px] uppercase tracking-[0.22em] text-gold flex items-center gap-1.5"><Building className="w-3.5 h-3.5" /> Structure</span><p className="text-sm text-ivory/90">{summary.elevation}</p></div>}
            {summary.commercial && <div className="space-y-1.5"><span className="text-[10px] uppercase tracking-[0.22em] text-gold flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> Commercial Podium</span><p className="text-sm text-ivory/90">{summary.commercial}</p></div>}
            {summary.parking && <div className="space-y-1.5"><span className="text-[10px] uppercase tracking-[0.22em] text-gold">Parking Innovation</span><p className="text-sm text-ivory/90">{summary.parking}</p></div>}
            {summary.configurations && <div className="space-y-1.5"><span className="text-[10px] uppercase tracking-[0.22em] text-gold">Configurations</span><p className="text-sm text-ivory/90">{summary.configurations}</p></div>}
          </div>
        </section>
      )}

      <section className="py-20 max-w-7xl mx-auto px-5 md:px-10">
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-3"><p className="text-xs uppercase tracking-[0.28em] text-gold">Introduction</p><h2 className="font-serif text-4xl text-champagne">Development Overview</h2></div>
          <div className="lg:col-span-8 text-ivory/80 text-base md:text-lg leading-relaxed font-light"><p>{project.overview}</p></div>
        </Reveal>
      </section>

      <section className="py-20 bg-charcoal border-y border-white/10">
        <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div><p className="text-xs uppercase tracking-[0.28em] text-gold">Visual Dossier</p><h2 className="font-serif text-4xl text-ivory mt-2">Renders, Interiors &amp; Floor Plans</h2></div>
            <div className="flex flex-wrap gap-2">
              {[{ key: 'exterior', label: 'Exterior Renders' }, { key: 'interior', label: 'Interior Galleries' }, { key: 'floorplan', label: 'Floor Plan Visuals' }].map((tab) => (
                <button key={tab.key} onClick={() => setActiveGalleryTab(tab.key)} className={`text-xs uppercase tracking-[0.18em] px-5 py-3 border ${activeGalleryTab === tab.key ? 'bg-gold text-obsidian border-gold font-semibold' : 'border-white/15 text-ivory/75 hover:border-gold/50'}`}>{tab.label}</button>
              ))}
            </div>
          </div>
          {galleryMedia.length === 0 ? (
            <div className="border border-white/10 bg-obsidian/60 p-12 text-center text-sm text-muted">No visuals uploaded in this category yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {galleryMedia.map((item) => (
                <div key={item.id} onClick={() => setLightboxItem({ type: 'image', url: item.file_url, title: item.title, caption: item.caption })} className="group cursor-pointer bg-obsidian border border-white/10 hover:border-gold/50 overflow-hidden">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img src={item.file_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <span className="absolute top-3 right-3 bg-obsidian/80 border border-gold/30 p-2 text-champagne opacity-0 group-hover:opacity-100"><Expand className="w-4 h-4" /></span>
                  </div>
                  <div className="p-5 space-y-1"><h4 className="font-serif text-2xl text-champagne">{item.title}</h4>{item.caption && <p className="text-xs text-muted">{item.caption}</p>}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {project.floor_plans_data?.length > 0 && (
        <section className="py-20 max-w-7xl mx-auto px-5 md:px-10 space-y-12">
          <Reveal><p className="text-xs uppercase tracking-[0.28em] text-gold">Spatial Schedules</p><h2 className="font-serif text-4xl text-ivory mt-2">Floor Plan &amp; Carpet Area Dimensions</h2></Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {project.floor_plans_data.map((plan, idx) => (
              <div key={idx} className="bg-charcoal border border-gold/25 p-7 space-y-6">
                <div className="space-y-2 border-b border-white/10 pb-5">
                  <h3 className="font-serif text-3xl text-champagne">{plan.name}</h3>
                  <p className="text-xs uppercase tracking-[0.18em] text-gold">{plan.carpetArea}</p>
                </div>
                <div className="space-y-3">
                  {plan.rooms?.map((room, rIdx) => (
                    <div key={rIdx} className="flex items-start justify-between gap-4 text-xs border-b border-white/5 pb-2.5">
                      <div><p className="text-ivory font-medium">{room.label}</p><p className="text-muted mt-0.5">{room.dimensions}</p></div>
                      <span className="text-champagne text-right shrink-0">{room.area}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="py-20 bg-charcoal border-y border-white/10">
        <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4 space-y-3"><p className="text-xs uppercase tracking-[0.28em] text-gold">Building Features</p><h2 className="font-serif text-4xl text-champagne">Amenities &amp; Infrastructure</h2></div>
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {project.amenities?.map((a, idx) => (
                <div key={idx} className="flex items-start gap-3 bg-obsidian/70 border border-white/10 p-4"><Check className="w-4 h-4 text-gold mt-0.5 shrink-0" /><span className="text-sm text-ivory/85">{a}</span></div>
              ))}
            </div>
          </div>
          {project.specifications?.length > 0 && (
            <div className="pt-12 border-t border-white/10 space-y-8">
              <div><p className="text-xs uppercase tracking-[0.28em] text-gold">Material Standards</p><h3 className="font-serif text-3xl text-ivory mt-2">Interior &amp; Engineering Specifications</h3></div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {project.specifications.map((spec, sIdx) => (
                  <div key={sIdx} className="bg-obsidian border border-white/10 p-6 space-y-3">
                    <h4 className="text-xs uppercase tracking-[0.22em] text-gold font-semibold">{spec.category}</h4>
                    <ul className="space-y-2 text-sm text-ivory/80">{spec.items.map((line, lIdx) => <li key={lIdx}>• {line}</li>)}</ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="py-20 max-w-7xl mx-auto px-5 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-3"><p className="text-xs uppercase tracking-[0.28em] text-gold">Connectivity</p><h2 className="font-serif text-4xl text-champagne">Location &amp; Landmarks</h2></div>
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {project.location_highlights?.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 bg-charcoal border border-white/10 px-5 py-4">
                <span className="text-sm text-ivory/90">{item.label}</span>
                <span className="inline-flex items-center gap-1.5 text-xs text-gold font-medium shrink-0"><Clock className="w-3.5 h-3.5" />{item.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {project.construction_updates?.length > 0 && (
        <section className="py-20 bg-charcoal border-t border-white/10">
          <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div><p className="text-xs uppercase tracking-[0.28em] text-gold">Site Log</p><h2 className="font-serif text-4xl text-ivory mt-2">Latest Construction Progress</h2></div>
              <Link to="/construction-progress" className="text-xs uppercase tracking-[0.2em] text-gold hover:text-champagne">Full Progress Timeline →</Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {project.construction_updates.slice(0, 2).map((u) => (
                <div key={u.id} className="bg-obsidian border border-white/10 p-6 space-y-4">
                  <div className="flex items-center justify-between text-xs text-gold">
                    <span className="uppercase tracking-[0.2em]">{u.phase_badge}</span>
                    <span className="inline-flex items-center gap-1.5 text-muted"><Calendar className="w-3.5 h-3.5" /> {u.update_date}</span>
                  </div>
                  <h3 className="font-serif text-2xl text-champagne">{u.milestone_title}</h3>
                  <p className="text-sm text-ivory/75">{u.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="enquire" className="py-24 bg-obsidian border-t border-gold/20">
        <div className="max-w-4xl mx-auto px-5 md:px-10 space-y-8">
          <div className="text-center space-y-3">
            <p className="text-xs uppercase tracking-[0.28em] text-gold">Private Desk</p>
            <h2 className="font-serif text-4xl md:text-5xl text-champagne">Enquire About {project.name}</h2>
          </div>
          <div className="bg-charcoal border border-gold/25 p-7 md:p-12"><EnquiryForm projectId={project.id} projectName={project.name} /></div>
        </div>
      </section>

      <MediaLightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />
    </div>
  );
}
