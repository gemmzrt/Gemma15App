import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
// El CSS se carga vía CDN en index.html, eliminamos la importación local fallida
// import './index.css'; 

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);