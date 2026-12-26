import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/luckiest-guy/400.css';
import './styles.css';
import { App } from './App';
import { Boundary, AppCrash } from './ui/Boundary';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Boundary fallback={<AppCrash />}>
      <App />
    </Boundary>
  </React.StrictMode>,
);
