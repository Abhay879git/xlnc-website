import { useEffect, useState } from 'react';
import { api } from '../services/api';

const DEFAULT_CONTACT = {
  contact_email: 'Xlncprimedevlop@gmail.com',
  contact_location: 'Khadilkar Road & Navakal Path, Girgaon, Mumbai',
};

export default function useSiteSettings() {
  const [settings, setSettings] = useState(DEFAULT_CONTACT);

  useEffect(() => {
    api.getHomeSettings()
      .then((result) => setSettings((current) => ({ ...current, ...(result.home_content || {}) })))
      .catch(() => {});
  }, []);

  return settings;
}
