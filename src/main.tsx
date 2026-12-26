import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/luckiest-guy/400.css';
import './styles.css';
import { App } from './App';
import { Boundary, AppCrash } from './ui/Boundary';
import { patchWebGLPrecision } from './ui/webglPatch';

// iOS Safari getShaderPrecisionFormat() can return null and crash three.js — patch before any canvas.
patchWebGLPrecision();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Boundary fallback={<AppCrash />}>
      <App />
    </Boundary>
  </React.StrictMode>,
);
