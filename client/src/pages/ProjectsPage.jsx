import React, { useEffect, useState } from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import ProjectCard from '../components/ProjectCard';
import Reveal from '../components/Reveal';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getProjects().then(setProjects).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="pt-36 pb-28 min-h-screen bg-obsidian">
      <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-16">
        <Reveal className="max-w-3xl space-y-5 border-b border-gold/20 pb-12">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">Development Directory</p>
          <h1 className="font-serif text-5xl md:text-6xl text-champagne">Our Developments</h1>
          <p className="text-base text-ivory/75 font-light leading-relaxed">
            Explore XLNC Prime Developers&apos; signature developments across Mumbai.
          </p>
        </Reveal>
        {loading && <div className="flex justify-center py-24 text-gold"><Loader2 className="w-8 h-8 animate-spin" /></div>}
        {error && (
          <div className="flex items-center gap-3 bg-red-950/40 border border-red-500/40 p-5 text-red-200 text-sm">
            <AlertCircle className="w-5 h-5" /><span>{error}</span>
          </div>
        )}
        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {projects.map((project, idx) => (
              <Reveal key={project.id} delay={idx * 100}><ProjectCard project={project} /></Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}