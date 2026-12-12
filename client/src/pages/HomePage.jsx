import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import Reveal from '../components/Reveal';
import ProjectCard from '../components/ProjectCard';
import EnquiryForm from '../components/EnquiryForm';

export default function HomePage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroImage, setHeroImage] = useState('');
  const [heroVideo, setHeroVideo] = useState('');
  const [videoAllowed, setVideoAllowed] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const videoRef = useRef(null);
  const [homeContent, setHomeContent] = useState({
    hero_eyebrow: 'XLNC Prime Developers · Mumbai, India',
    hero_title: 'Architecture Crafted for Enduring Distinction.',
    hero_description: "From South Mumbai's historic Girgaon precinct to next-generation executive spaces, XLNC Prime Developers unites structural discipline, refined residences, and modern engineering.",
    hero_primary_label: 'Explore XLNC Astro', hero_secondary_label: 'View All Developments',
    company_eyebrow: 'About XLNC Prime Developers', company_title: 'Thoughtful Places. Lasting Value.',
    company_description: 'XLNC Prime Developers is a Mumbai real estate company focused on shaping thoughtful places to live and work, with careful planning, considered design, and lasting value for the communities they serve.',
    portfolio_eyebrow: 'Curated Portfolio', portfolio_title: 'Featured Developments', portfolio_link_label: 'Complete Portfolio',
    contact_eyebrow: 'Private Consultation', contact_title: 'Connect with XLNC Prime Developers',
    contact_description: 'Request official floor plans, schedule a site briefing at Khadilkar Road, Girgaon, or register priority interest for XLNC Chambers.',
    contact_email: 'Xlncprimedevlop@gmail.com', contact_location: 'Khadilkar Road & Navakal Path, Girgaon, Mumbai',
  });

  useEffect(() => {
    api.getProjects().then(setProjects).catch(() => {}).finally(() => setLoading(false));
    api.getHomeSettings().then((settings) => {
      if (settings.home_hero_image) setHeroImage(settings.home_hero_image);
      setHeroVideo(settings.home_hero_video || '');
      if (settings.home_content) setHomeContent((current) => ({ ...current, ...settings.home_content }));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = navigator.connection;
    const update = () => {
      const allowed = !motion.matches && !connection?.saveData
        && !['slow-2g', '2g', '3g'].includes(connection?.effectiveType);
      setVideoAllowed(allowed);
      if (!allowed) setVideoPlaying(false);
    };
    update();
    motion.addEventListener('change', update);
    connection?.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      connection?.removeEventListener('change', update);
    };
  }, []);

  const toggleVideo = () => {
    const video = videoRef.current;
    if (video.paused) video.play().catch(() => setVideoPlaying(false));
    else video.pause();
  };

  return (
    <div>
      <section className="relative min-h-screen flex items-end pb-20 md:pb-28 pt-32 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url('${heroImage}')` }}
        />
        {heroVideo && videoAllowed && (
          <video
            ref={videoRef}
            src={heroVideo}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
            onPlaying={() => setVideoPlaying(true)}
            onPause={() => setVideoPlaying(false)}
            onError={() => { setVideoPlaying(false); setHeroVideo(''); }}
            className={`absolute inset-0 h-full w-full object-cover ${videoPlaying ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/70 to-obsidian/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian/90 via-obsidian/40 to-transparent" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 md:px-10 w-full">
          <div className="max-w-3xl space-y-7">
            <div className="inline-flex items-center gap-3 border border-gold/35 bg-obsidian/65 px-4 py-2">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" />
              <span className="text-[11px] uppercase tracking-[0.26em] text-champagne">
                {homeContent.hero_eyebrow}
              </span>
            </div>
            <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl leading-[1.03] text-ivory font-normal">
              {homeContent.hero_title}
            </h1>
            <p className="text-base md:text-lg text-ivory/80 font-light leading-relaxed max-w-2xl">
              {homeContent.hero_description}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/projects/xlnc-astro" className="inline-flex items-center gap-3 bg-gold hover:bg-champagne text-obsidian text-xs uppercase tracking-[0.22em] font-semibold px-8 py-4 transition-all">
                {homeContent.hero_primary_label} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/projects" className="inline-flex items-center gap-3 border border-gold/45 hover:border-champagne text-champagne text-xs uppercase tracking-[0.22em] px-8 py-4 transition-all bg-obsidian/45">
                {homeContent.hero_secondary_label}
              </Link>
            </div>
          </div>
        </div>
        {heroVideo && videoAllowed && (
          <button type="button" onClick={toggleVideo} className="absolute bottom-4 left-5 z-10 border border-gold/45 bg-obsidian/90 px-3 py-2 text-xs text-champagne md:left-10">
            {videoPlaying ? 'Pause background video' : 'Play background video'}
          </button>
        )}
      </section>

      <section className="py-24 bg-obsidian border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 md:px-10">
          <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs uppercase tracking-[0.28em] text-gold">{homeContent.company_eyebrow}</p>
              <h2 className="font-serif text-4xl md:text-5xl text-champagne leading-tight">
                {homeContent.company_title}
              </h2>
            </div>
            <div className="lg:col-span-7 text-ivory/80 leading-relaxed text-base md:text-lg font-light">
              <p>{homeContent.company_description}</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-24 bg-charcoal border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-14">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.28em] text-gold">{homeContent.portfolio_eyebrow}</p>
              <h2 className="font-serif text-4xl md:text-5xl text-ivory">{homeContent.portfolio_title}</h2>
            </div>
            <Link to="/projects" className="text-xs uppercase tracking-[0.22em] text-gold hover:text-champagne inline-flex items-center gap-2">
              {homeContent.portfolio_link_label} <ArrowRight className="w-4 h-4" />
            </Link>
          </Reveal>
          {loading ? (
            <div className="flex justify-center py-20 text-gold"><Loader2 className="w-7 h-7 animate-spin" /></div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              {projects.map((p, idx) => (
                <Reveal key={p.id} delay={idx * 120}><ProjectCard project={p} /></Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-24 bg-obsidian border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 md:px-10">
          <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-12 bg-charcoal border border-gold/25 p-8 md:p-14">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs uppercase tracking-[0.28em] text-gold">{homeContent.contact_eyebrow}</p>
              <h2 className="font-serif text-4xl text-champagne leading-tight">{homeContent.contact_title}</h2>
              <p className="text-sm text-ivory/75 leading-relaxed">
                {homeContent.contact_description}
              </p>
              <div className="pt-4 space-y-2 text-xs text-muted">
                <p>Email: <a href={`mailto:${homeContent.contact_email}`} className="text-champagne hover:text-gold">{homeContent.contact_email}</a></p>
                <p>Site Junction: {homeContent.contact_location}</p>
              </div>
            </div>
            <div className="lg:col-span-7"><EnquiryForm /></div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
