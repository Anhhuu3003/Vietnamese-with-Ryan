'use client';

import { useEffect } from 'react';

export default function MaterialWebLoader() {
  useEffect(() => {
    import('@material/web/all.js').catch((err) => {
      console.warn('Material Web components load warning:', err);
    });
  }, []);

  return null;
}
