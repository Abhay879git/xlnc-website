import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin } from 'lucide-react';

export default function ProjectCard({ project }) {
  return (
    <Link
      to={`/projects/${project.slug}`}
      className="group block bg-charcoal border border-white/10 hover:border-gold/50 transition-all duration-500 overflow-hidden"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-obsidian">
        {project.hero_image ? (
          <img
            src={project.hero_image}
            alt={project.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105 opacity-90 group-hover:opacity-100"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted text-xs uppercase tracking-widest">
            Visual Pending
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/20 to-transparent" />
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          <span className="text-[10px] uppercase tracking-[0.2em] bg-obsidian/85 text-champagne border border-gold/35 px-3 py-1">
            {project.status}
          </span>
          {project.is_demo && (
            <span className="text-[10px] uppercase tracking-[0.16em] bg-obsidian/85 text-gold/80 border border-white/15 px-2.5 py-1">
              Demonstration Content
            </span>
          )}
        </div>
      </div>
      <div className="p-7 md:p-8 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-3xl text-champagne tracking-wide group-hover:text-gold transition-colors">
              {project.name}
            </h3>
            <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-muted mt-1.5">
              <MapPin className="w-3.5 h-3.5 text-gold shrink-0" />
              {project.location}
            </p>
          </div>
          <span className="w-10 h-10 rounded-full border border-gold/30 flex items-center justify-center text-gold group-hover:bg-gold group-hover:text-obsidian transition-all duration-300 shrink-0">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
        <p className="text-sm text-ivory/75 leading-relaxed line-clamp-2">{project.tagline}</p>
        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-gold">
          <span>Explore Development</span>
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </div>
      </div>
    </Link>
  );
}
