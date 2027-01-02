import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { initTauriBridge } from './services/tauriBridge'

// Disable browser-like Edge/WebView2 context menus (Share, Copy Link, Inspect) and browser shortcuts
window.addEventListener('contextmenu', (e) => {
  const target = e.target as HTMLElement | null;
  const tag = target?.tagName?.toLowerCase();
  if (tag !== 'input' && tag !== 'textarea') {
    e.preventDefault();
  }
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (
    e.key === 'F12' ||
    (e.ctrlKey && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
    (e.ctrlKey && (k === 'u' || k === 'l' || k === 'p')) ||
    (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))
  ) {
    e.preventDefault();
  }
});

initTauriBridge()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
