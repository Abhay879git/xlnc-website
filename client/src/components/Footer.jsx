import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MessageCircle, MapPin } from 'lucide-react';
import XLNCLogo from './XLNCLogo';

export default function Footer() {
  return (
    <footer className="bg-[#050506] border-t border-gold/20 pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-5 md:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          <div className="md:col-span-5 space-y-5">
            <XLNCLogo />
            <p className="text-sm text-muted leading-relaxed max-w-md">
              XLNC Prime Developers crafts residential and commercial landmarks in Mumbai, anchored
              by structural precision, thoughtful spatial planning, and enduring value.
            </p>
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold/80 border border-gold/25 inline-block px-3 py-1.5">
              XLNC Astro details sourced from official brochure · Unconfirmed entries marked as Demo
            </p>
          </div>
          <div className="md:col-span-3 space-y-4">
            <h4 className="text-xs uppercase tracking-[0.24em] text-gold font-sans">Developments</h4>
            <ul className="space-y-3 text-sm text-ivory/75">
              <li><Link to="/projects/xlnc-astro" className="hover:text-champagne">XLNC Astro — Girgaon</Link></li>
              <li><Link to="/projects/xlnc-chambers" className="hover:text-champagne">XLNC Chambers — Upcoming</Link></li>
              <li><Link to="/construction-progress" className="hover:text-champagne">Construction Progress</Link></li>
              <li><Link to="/admin" className="hover:text-champagne">Admin Dashboard</Link></li>
            </ul>
          </div>
          <div className="md:col-span-4 space-y-4">
            <h4 className="text-xs uppercase tracking-[0.24em] text-gold font-sans">Developer Desk</h4>
            <div className="space-y-3 text-sm text-ivory/80">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gold mt-0.5 shrink-0" />
                <span>Khadilkar Road &amp; Navakal Path, Girgaon, Mumbai</span>
              </div>
              <a href="mailto:Xlncprimedevlop@gmail.com" className="flex items-center gap-3 hover:text-champagne">
                <Mail className="w-4 h-4 text-gold shrink-0" /><span>Xlncprimedevlop@gmail.com</span>
              </a>
              <a href="tel:+912200000000" className="flex items-center gap-3 hover:text-champagne">
                <Phone className="w-4 h-4 text-gold shrink-0" /><span>+91 22 0000 0000 [Demo Number]</span>
              </a>
              <a
                href="https://wa.me/919800000000?text=Hello%20XLNC%20Prime%20Developers"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-gold border border-gold/35 hover:bg-gold hover:text-obsidian px-4 py-2.5 transition-all mt-2"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp Concierge [Demo]
              </a>
            </div>
          </div>
        </div>
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <p>© {new Date().getFullYear()} XLNC PRIME DEVELOPERS. Mumbai, India.</p>
          <p>Architecture · Precision · Integrity</p>
        </div>
      </div>
    </footer>
  );
}