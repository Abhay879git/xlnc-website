import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function MediaLightbox({ item, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    if (item) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 md:p-10" onClick={onClose}>
      <button onClick={onClose} className="absolute top-6 right-6 text-champagne p-2 border border-gold/30" aria-label="Close">
        <X className="w-5 h-5" />
      </button>
      <div className="max-w-5xl w-full space-y-4" onClick={(e) => e.stopPropagation()}>
        {item.type === 'video' ? (
          <video src={item.url} controls autoPlay className="w-full max-h-[78vh] bg-black border border-gold/25" />
        ) : (
          <img src={item.url} alt={item.title || 'Preview'} className="w-full max-h-[78vh] object-contain mx-auto border border-gold/25" />
        )}
        {(item.title || item.caption) && (
          <div className="text-center space-y-1">
            {item.title && <h4 className="font-serif text-2xl text-champagne">{item.title}</h4>}
            {item.caption && <p className="text-xs text-muted">{item.caption}</p>}
          </div>
        )}
      </div>
    </div>
  );
}