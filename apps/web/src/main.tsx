import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { queryClient } from '@/lib/query-client';
import App from './App';
import './index.css';
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/archivo/300.css'; 
import '@fontsource/archivo/400.css'; 
import '@fontsource/archivo/500.css'; 
import '@fontsource/archivo/700.css'; 

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        <Toaster richColors position="top-right" />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);