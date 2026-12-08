import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Building2, Cpu, ArrowRight, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import Reveal from '../components/Reveal';
import ProjectCard from '../components/ProjectCard';
import EnquiryForm from '../components/EnquiryForm';

export default function HomePage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getProjects().then(setProjects).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <section className="relative min-h-screen flex items-end pb-20 md:pb-28 pt-32 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=2000&q=85')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/70 to-obsidian/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian/90 via-obsidian/40 to-transparent" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 md:px-10 w-full">
          <div className="max-w-3xl space-y-7">
            <div className="inline-flex items-center gap-3 border border-gold/35 bg-obsidian/65 px-4 py-2">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" />
              <span className="text-[11px] uppercase tracking-[0.26em] text-champagne">
                XLNC Prime Developers · Mumbai, India
              </span>
            </div>
            <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl leading-[1.03] text-ivory font-normal">
              Architecture Crafted for <span className="text-champagne italic">Enduring</span> Distinction.
            </h1>
            <p className="text-base md:text-lg text-ivory/80 font-light leading-relaxed max-w-2xl">
              From South Mumbai&apos;s historic Girgaon precinct to next-generation executive spaces,
              XLNC Prime Developers unites structural discipline, refined residences, and modern engineering.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/projects/xlnc-astro" className="inline-flex items-center gap-3 bg-gold hover:bg-champagne text-obsidian text-xs uppercase tracking-[0.22em] font-semibold px-8 py-4 transition-all">
                Explore XLNC Astro <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/projects" className="inline-flex items-center gap-3 border border-gold/45 hover:border-champagne text-champagne text-xs uppercase tracking-[0.22em] px-8 py-4 transition-all bg-obsidian/45">
                View All Developments
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 bg-obsidian border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 md:px-10">
          <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs uppercase tracking-[0.28em] text-gold">The XLNC Philosophy</p>
              <h2 className="font-serif text-4xl md:text-5xl text-champagne leading-tight">
                Where South Mumbai Heritage Meets Modern Precision.
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-6 text-ivory/80 leading-relaxed text-base md:text-lg font-light">
              <p>
                XLNC Prime Developers approaches urban real estate with quiet conviction: every
                square foot should balance comfort, safety, and long-term usability.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-gold/20">
                <div className="space-y-2">
                  <Building2 className="w-5 h-5 text-gold" />
                  <h4 className="font-serif text-2xl text-champagne">G + 23 Storeys</h4>
                  <p className="text-xs text-muted">XLNC Astro flagship combining residential &amp; G+2 commercial spaces.</p>
                </div>
                <div className="space-y-2">
                  <Cpu className="w-5 h-5 text-gold" />
                  <h4 className="font-serif text-2xl text-champagne">Automated Parking</h4>
                  <p className="text-xs text-muted">40-car robotic basement parking system eliminating manual congestion.</p>
                </div>
                <div className="space-y-2">
                  <ShieldCheck className="w-5 h-5 text-gold" />
                  <h4 className="font-serif text-2xl text-champagne">Safety First</h4>
                  <p className="text-xs text-muted">Earthquake-resistant frame, fire-rated doors, and 24x7 CCTV surveillance.</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-24 bg-charcoal border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-14">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.28em] text-gold">Curated Portfolio</p>
              <h2 className="font-serif text-4xl md:text-5xl text-ivory">Featured Developments</h2>
            </div>
            <Link to="/projects" className="text-xs uppercase tracking-[0.22em] text-gold hover:text-champagne inline-flex items-center gap-2">
              Complete Portfolio <ArrowRight className="w-4 h-4" />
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
              <p className="text-xs uppercase tracking-[0.28em] text-gold">Private Consultation</p>
              <h2 className="font-serif text-4xl text-champagne leading-tight">Connect with XLNC Prime Developers</h2>
              <p className="text-sm text-ivory/75 leading-relaxed">
                Request official floor plans, schedule a site briefing at Khadilkar Road, Girgaon, or register priority interest for XLNC Chambers.
              </p>
              <div className="pt-4 space-y-2 text-xs text-muted">
                <p>Email: <a href="mailto:Xlncprimedevlop@gmail.com" className="text-champagne hover:text-gold">Xlncprimedevlop@gmail.com</a></p>
                <p>Site Junction: Khadilkar Road &amp; Navakal Path, Girgaon, Mumbai</p>
              </div>
            </div>
            <div className="lg:col-span-7"><EnquiryForm /></div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}