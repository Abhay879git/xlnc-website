import React, { useEffect, useState } from 'react';
import { Calendar, MapPin, PlayCircle, Loader2, AlertCircle, Expand } from 'lucide-react';
import { api } from '../services/api';
import Reveal from '../components/Reveal';
import MediaLightbox from '../components/MediaLightbox';

export default function ConstructionProgressPage() {
  const [projects, setProjects] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('all');
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightboxItem, setLightboxItem] = useState(null);

  useEffect(() => { api.getProjects().then(setProjects).catch(() => {}); }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.getConstructionProgress(selectedSlug).then(setUpdates).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [selectedSlug]);

  return (
    <div className="pt-36 pb-28 min-h-screen bg-obsidian">
      <div className="max-w-6xl mx-auto px-5 md:px-10 space-y-14">
        <Reveal className="space-y-5 border-b border-gold/20 pb-10">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">Engineering &amp; Execution Log</p>
          <h1 className="font-serif text-5xl md:text-6xl text-champagne">Construction Progress</h1>
          <p className="text-base text-ivory/75 font-light max-w-2xl">
            Dated milestone photography, site walkthrough videos, and structural progress updates across XLNC Prime developments.
          </p>
          <div className="flex flex-wrap gap-2 pt-3">
            <button onClick={() => setSelectedSlug('all')} className={`text-xs uppercase tracking-[0.18em] px-5 py-2.5 border ${selectedSlug === 'all' ? 'bg-gold text-obsidian border-gold font-semibold' : 'border-white/15 text-ivory/75'}`}>
              All Developments
            </button>
            {projects.map((p) => (
              <button key={p.id} onClick={() => setSelectedSlug(p.slug)} className={`text-xs uppercase tracking-[0.18em] px-5 py-2.5 border ${selectedSlug === p.slug ? 'bg-gold text-obsidian border-gold font-semibold' : 'border-white/15 text-ivory/75'}`}>
                {p.name}
              </button>
            ))}
          </div>
        </Reveal>

        {loading && <div className="flex justify-center py-20 text-gold"><Loader2 className="w-8 h-8 animate-spin" /></div>}
        {error && <div className="bg-red-950/40 border border-red-500/40 p-5 text-red-200 text-sm flex items-center gap-3"><AlertCircle className="w-5 h-5" />{error}</div>}
        {!loading && !error && updates.length > 0 && (
          <div className="relative pl-6 md:pl-10 border-l border-gold/30 space-y-14">
            {updates.map((u) => (
              <div key={u.id} className="relative">
                <span className="absolute -left-[31px] md:-left-[47px] top-2 w-3.5 h-3.5 rounded-full bg-gold ring-4 ring-obsidian" />
                <div className="bg-charcoal border border-white/10 p-6 md:p-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[11px] uppercase tracking-[0.2em] bg-obsidian border border-gold/35 text-gold px-3 py-1">{u.project_name}</span>
                      <span className="text-[11px] uppercase tracking-[0.18em] text-champagne">{u.phase_badge}</span>
                      {u.is_demo && <span className="text-[10px] uppercase tracking-[0.16em] text-muted border border-white/15 px-2.5 py-0.5">Demonstration Content</span>}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-gold" /> {u.project_location}</span>
                      <span className="inline-flex items-center gap-1.5 text-champagne"><Calendar className="w-3.5 h-3.5 text-gold" /> {u.update_date}</span>
                    </div>
                  </div>
                  <h3 className="font-serif text-3xl text-ivory">{u.milestone_title}</h3>
                  <p className="text-sm md:text-base text-ivory/80 leading-relaxed font-light">{u.description}</p>
                  {u.media_items?.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                      {u.media_items.map((media, mIdx) => (
                        <div key={mIdx} onClick={() => setLightboxItem({ type: media.type, url: media.url, title: u.milestone_title, caption: media.caption })} className="group relative aspect-video bg-obsidian border border-white/10 hover:border-gold/50 cursor-pointer overflow-hidden">
                          {media.type === 'video' ? (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-champagne"><PlayCircle className="w-10 h-10 text-gold" /><span className="text-[11px] uppercase tracking-widest">Play Site Video</span></div>
                          ) : (
                            <>
                              <img src={media.url} alt={media.caption || u.milestone_title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                              <span className="absolute top-2.5 right-2.5 bg-obsidian/80 p-1.5 text-champagne opacity-0 group-hover:opacity-100"><Expand className="w-3.5 h-3.5" /></span>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <MediaLightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />
    </div>
  );
}