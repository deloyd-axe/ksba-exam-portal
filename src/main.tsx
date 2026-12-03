import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// Subtle DevTools signature
console.info(
  '%c GAR AI LABS %c Developed & maintained by Ewoke Lenny Bryan · https://www.garailabs.tech/projects/ksbsa',
  'background:#111111;color:#ffffff;font-weight:800;padding:2px 6px;border-radius:4px;letter-spacing:0.08em;',
  'color:#004aad;font-weight:600;',
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
