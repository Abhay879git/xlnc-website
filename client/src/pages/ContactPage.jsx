import React, { useEffect, useState } from 'react';
import { Mail, MapPin, Phone, MessageCircle } from 'lucide-react';
import { api } from '../services/api';
import Reveal from '../components/Reveal';
import EnquiryForm from '../components/EnquiryForm';
import useSiteSettings from '../hooks/useSiteSettings';

export default function ContactPage() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState({ id: null, name: 'General Enquiry' });
  const siteSettings = useSiteSettings();

  useEffect(() => { api.getProjects().then(setProjects).catch(() => {}); }, []);

  return (
    <div className="pt-36 pb-28 min-h-screen bg-obsidian">
      <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-16">
        <Reveal className="max-w-3xl space-y-5 border-b border-gold/20 pb-10">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">Private Advisory</p>
          <h1 className="font-serif text-5xl md:text-6xl text-champagne">Contact Us</h1>
          <p className="text-base text-ivory/75 font-light">Reach XLNC Prime Developers for residential or commercial inquiries or scheduled site visits in Girgaon, Mumbai.</p>
        </Reveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-8">
            <div className="bg-charcoal border border-white/10 p-8 space-y-6">
              <h2 className="font-serif text-3xl text-champagne">Direct Channels</h2>
              <div className="space-y-5 text-sm">
                <div className="flex items-start gap-4"><MapPin className="w-5 h-5 text-gold mt-0.5 shrink-0" /><div><p className="text-xs uppercase tracking-[0.18em] text-gold mb-1">Office &amp; Site Location</p><p className="text-ivory/85">{siteSettings.contact_location}</p></div></div>
                <div className="flex items-start gap-4"><Mail className="w-5 h-5 text-gold mt-0.5 shrink-0" /><div><p className="text-xs uppercase tracking-[0.18em] text-gold mb-1">Official Email</p><a href={`mailto:${siteSettings.contact_email}`} className="text-ivory hover:text-champagne">{siteSettings.contact_email}</a></div></div>
              </div>
              <div className="flex items-start gap-4">
  <Phone className="w-5 h-5 text-gold mt-0.5 shrink-0" />
  <div>
    <p className="text-xs uppercase tracking-[0.18em] text-gold mb-1">Phone</p>
    <a href="tel:+918928914464" className="text-ivory hover:text-champagne">
      +91 89289 14464
    </a>
  </div>
</div>
<div>
  <a
    href="https://wa.me/918928914464?text=Hello%20XLNC%20Prime%20Developers"
    target="_blank"
    rel="noreferrer"
    className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-gold border border-gold/35 hover:bg-gold hover:text-obsidian px-4 py-2.5 transition-all"
  >
    <MessageCircle className="w-4 h-4" /> WhatsApp Concierge
  </a>
</div>
            </div>
          </div>
          <div className="lg:col-span-7 bg-charcoal border border-gold/25 p-8 md:p-10 space-y-6">
            <div><h2 className="font-serif text-3xl text-champagne">Send an Enquiry</h2></div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] text-gold mb-2">Development of Interest</label>
              <select
                value={selectedProject.id || ''}
                onChange={(e) => {
                  const found = projects.find((p) => String(p.id) === e.target.value);
                  setSelectedProject(found ? { id: found.id, name: found.name } : { id: null, name: 'General Enquiry' });
                }}
                className="w-full bg-obsidian border border-white/15 px-4 py-3 text-sm text-ivory outline-none"
              >
                <option value="">General Enquiry</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.location}</option>)}
              </select>
            </div>
            <EnquiryForm key={selectedProject.name} projectId={selectedProject.id} projectName={selectedProject.name} />
          </div>
        </div>
      </div>
    </div>
  );
}
