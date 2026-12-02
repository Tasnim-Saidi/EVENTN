import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import AnimatedBackground from '../components/common/AnimatedBackground.jsx';
import TitrePage from '../components/common/TitrePage.jsx';

export default function PublicLayout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="relative">
      <TitrePage />
      <AnimatedBackground />
      <div className="relative z-10">
        <Header />
        <main className="w-full pt-20 min-h-[calc(100vh-20rem)]">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
