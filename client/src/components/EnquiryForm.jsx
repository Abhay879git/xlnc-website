import React, { useState } from 'react';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export default function EnquiryForm({ projectId = null, projectName = 'General Enquiry' }) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    message:
      projectName !== 'General Enquiry'
        ? `I would like to request the dossier and arrange a private consultation for ${projectName}.`
        : '',
    website: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  const validate = () => {
    const e = {};
    if (!form.full_name.trim() || form.full_name.trim().length < 2) e.full_name = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Please enter a valid email address.';
    if (form.phone.replace(/\D/g, '').length < 8) e.phone = 'Please enter a valid phone number.';
    if (!form.message.trim() || form.message.trim().length < 10) e.message = 'Minimum 10 characters required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setSubmitError('');
    setSubmittedMsg('');
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await api.submitEnquiry({ project_id: projectId, project_name: projectName, ...form });
      setSubmittedMsg(res.message);
      setForm({ full_name: '', email: '', phone: '', message: '', website: '' });
      setErrors({});
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div aria-hidden="true" className="sr-only">
        <label htmlFor="enquiry-website">Leave this field empty</label>
        <input id="enquiry-website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
      </div>
      {submittedMsg && (
        <div className="flex items-start gap-3 bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 p-4 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
          <span>{submittedMsg}</span>
        </div>
      )}
      {submitError && (
        <div className="flex items-start gap-3 bg-red-950/50 border border-red-500/40 text-red-200 p-4 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-400 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-gold mb-2">Full Name *</label>
          <input
            type="text"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            placeholder="Your full name"
            className="w-full bg-obsidian border border-white/15 focus:border-gold px-4 py-3 text-sm text-ivory outline-none"
          />
          {errors.full_name && <p className="text-xs text-red-400 mt-1.5">{errors.full_name}</p>}
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-gold mb-2">Phone Number *</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+91 98XXX XXXXX"
            className="w-full bg-obsidian border border-white/15 focus:border-gold px-4 py-3 text-sm text-ivory outline-none"
          />
          {errors.phone && <p className="text-xs text-red-400 mt-1.5">{errors.phone}</p>}
        </div>
      </div>
      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-gold mb-2">Email Address *</label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="name@domain.com"
          className="w-full bg-obsidian border border-white/15 focus:border-gold px-4 py-3 text-sm text-ivory outline-none"
        />
        {errors.email && <p className="text-xs text-red-400 mt-1.5">{errors.email}</p>}
      </div>
      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-gold mb-2">Enquiry Details *</label>
        <textarea
          rows={4}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full bg-obsidian border border-white/15 focus:border-gold px-4 py-3 text-sm text-ivory outline-none resize-none"
        />
        {errors.message && <p className="text-xs text-red-400 mt-1.5">{errors.message}</p>}
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-gold hover:bg-champagne text-obsidian font-medium text-xs uppercase tracking-[0.22em] px-8 py-4 transition-all disabled:opacity-60"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {loading ? 'Submitting Enquiry...' : 'Submit Private Enquiry'}
      </button>
    </form>
  );
}
