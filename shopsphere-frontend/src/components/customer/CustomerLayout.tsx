import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import ChatWidget from '@/features/chat/components/ChatWidget';

export function CustomerLayout() {
  return (
    <div className="flex min-h-[100svh] flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      {/* <ChatWidget/> */}
      <Footer />
    </div>
  );
}
