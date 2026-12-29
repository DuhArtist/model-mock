import { useEffect } from 'react';

const UMAMI_SCRIPT_URL = 'https://umami-production-13dbd73d.up.railway.app/script.js';
const UMAMI_WEBSITE_ID = '836654f8-5b7a-46f1-9d80-eb21f23d613e';

export function Analytics() {
  useEffect(() => {
    if (import.meta.env.DEV) return;

    const script = document.createElement('script');
    script.defer = true;
    script.src = UMAMI_SCRIPT_URL;
    script.setAttribute('data-website-id', UMAMI_WEBSITE_ID);
    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, []);

  return null;
}