import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../services/api';
import useSiteSettings from '../hooks/useSiteSettings';

export default function FAQAssistant() {
  const [open, setOpen] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [projects, setProjects] = useState([]);
  const { pathname } = useLocation();
  const siteSettings = useSiteSettings();

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    api.getProjects().then((items) => { if (active) setProjects(items); }).catch(() => {});
    return () => { active = false; };
  }, [open]);

  if (pathname.startsWith('/admin')) return null;

  const questions = [
    {
      question: 'What does XLNC Prime Developers do?',
      answer: 'XLNC Prime Developers is a Mumbai real estate company focused on residential and commercial developments, with an emphasis on thoughtful planning and considered design.',
    },
    ...projects.map((project) => ({
      question: `Tell me about ${project.name}`,
      answer: [project.location, project.status, project.tagline, project.overview].filter(Boolean).join(' '),
      link: { to: `/projects/${project.slug}`, label: `Explore ${project.name}` },
    })),
    {
      question: 'How can I request a brochure or arrange a visit?',
      answer: 'Send us an enquiry and tell us which development you are interested in. The team can follow up about available information and arranging a site briefing.',
      link: { to: '/contact', label: 'Contact the team' },
    },
    {
      question: 'How do I contact XLNC Prime Developers?',
      answer: `Email ${siteSettings.contact_email} or use the enquiry form and the team will get back to you.`,
      link: { to: '/contact', label: 'Open contact page' },
    },
  ];
  const selected = questions.find((item) => item.question === selectedQuestion);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <section aria-label="Frequently asked questions" className="w-[min(22rem,calc(100vw-2.5rem))] overflow-hidden border border-gold/35 bg-charcoal shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between border-b border-white/10 bg-obsidian px-5 py-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-gold">XLNC Prime Developers</p>
              <h2 className="mt-1 font-serif text-xl text-champagne">Quick answers</h2>
            </div>
            <button type="button" aria-label="Close FAQ assistant" onClick={() => setOpen(false)} className="p-2 text-ivory/70 hover:text-champagne">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="max-h-[min(65vh,30rem)] space-y-4 overflow-y-auto p-4">
            {selected && (
              <div className="border border-gold/25 bg-obsidian/70 p-4" aria-live="polite">
                <p className="text-xs font-medium leading-relaxed text-champagne">{selected.question}</p>
                <p className="mt-3 text-sm leading-relaxed text-ivory/80">{selected.answer}</p>
                {selected.link && (
                  <Link to={selected.link.to} onClick={() => setOpen(false)} className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-gold hover:text-champagne">
                    {selected.link.label}<ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            )}
            <div>
              <p className="mb-2 px-1 text-[10px] uppercase tracking-[0.18em] text-muted">{selected ? 'More questions' : 'Choose a question'}</p>
              <div className="space-y-2">
                {questions.filter((item) => item.question !== selectedQuestion).map((item) => (
                  <button key={item.question} type="button" onClick={() => setSelectedQuestion(item.question)} className="w-full border border-white/10 px-3.5 py-3 text-left text-xs leading-relaxed text-ivory/85 transition-colors hover:border-gold/40 hover:text-champagne">
                    {item.question}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="inline-flex items-center gap-2.5 border border-gold bg-gold px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-obsidian shadow-xl shadow-black/30 transition-colors hover:bg-champagne">
        {open ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
        {open ? 'Close' : 'FAQs'}
      </button>
    </div>
  );
}
