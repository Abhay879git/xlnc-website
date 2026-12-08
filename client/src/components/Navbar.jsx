import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Lock } from 'lucide-react';
import XLNCLogo from './XLNCLogo';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/projects', label: 'Developments' },
  { to: '/construction-progress', label: 'Construction' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
        scrolled || mobileOpen
          ? 'bg-obsidian/95 backdrop-blur-md border-b border-gold/20 py-3.5'
          : 'bg-gradient-to-b from-obsidian/90 via-obsidian/45 to-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 md:px-10 flex items-center justify-between">
        <Link to="/"><XLNCLogo compact={scrolled} /></Link>
        <nav className="hidden lg:flex items-center gap-9">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `text-xs uppercase tracking-[0.2em] transition-colors duration-300 ${
                  isActive ? 'text-champagne' : 'text-ivory/75 hover:text-gold'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-gold/85 hover:text-champagne border border-gold/35 hover:border-gold px-4 py-2 transition-all duration-300"
          >
            <Lock className="w-3 h-3" /> Admin
          </Link>
        </nav>
        <button
          onClick={() => setMobileOpen((p) => !p)}
          className="lg:hidden text-champagne p-2 border border-gold/25"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
      {mobileOpen && (
        <div className="lg:hidden bg-obsidian border-t border-gold/15 px-6 py-8 space-y-5">
          {navLinks.map((link) => (
            <NavLink key={link.to} to={link.to} className="block font-serif text-2xl text-ivory">
              {link.label}
            </NavLink>
          ))}
          <Link to="/admin" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-gold pt-3 border-t border-gold/15">
            <Lock className="w-3.5 h-3.5" /> Administrator Portal
          </Link>
        </div>
      )}
    </header>
  );
}