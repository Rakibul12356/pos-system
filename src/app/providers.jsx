import { QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from 'react-toastify';
import { queryClient } from '@/lib/queryClient';
import 'react-toastify/dist/ReactToastify.css';

export function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ToastContainer position="top-right" autoClose={3000} closeOnClick newestOnTop />
    </QueryClientProvider>
  );
}
