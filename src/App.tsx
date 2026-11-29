import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Hero } from './components/Hero.tsx';
import { Services } from './components/Services.tsx';
import { Experience } from './components/Experience.tsx';
import { WhyHireMe } from './components/WhyHireMe.tsx';
import { Portfolio } from './components/Portfolio.tsx';
import { Testimonials } from './components/Testimonials.tsx';
import { MarqueeBanner } from './components/MarqueeBanner.tsx';
import { BlogSection } from './components/BlogSection.tsx';
import { Footer } from './components/Footer.tsx';
import { CursorEffect } from './components/CursorEffect.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';

import { BookingModal } from './components/BookingModal.tsx';
import { CaseStudyModal } from './components/CaseStudyModal.tsx';
import { ServiceModal } from './components/ServiceModal.tsx';
import { BlogModal } from './components/BlogModal.tsx';

import { useSiteContent } from './hooks/useSiteContent.ts';
import type { ProjectRecord } from './types/cms.ts';
import type { ServiceItem } from './data/portfolioData.ts';
import type { FacebookPostItem } from '../lib/facebookFeed.ts';

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    window.location.pathname.startsWith('/admin/') ||
    window.location.hash === '#admin'
  );
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isAdminLocation());
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingInitialEmail, setBookingInitialEmail] = useState('');

  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [selectedPost, setSelectedPost] = useState<FacebookPostItem | null>(null);

  const cms = useSiteContent();

  useEffect(() => {
    const handleLocationChange = () => {
      setIsAdminRoute(isAdminLocation());
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const navigateToAdmin = () => {
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminRoute(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const navigateToSite = () => {
    if (window.location.pathname !== '/' || window.location.hash === '#admin') {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenBooking = () => {
    setBookingInitialEmail('');
    setIsBookingOpen(true);
  };

  const handleExplorePortfolio = () => {
    const el = document.getElementById('portfolio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (isAdminRoute) {
    return (
      <AdminDashboard
        content={cms.content}
        loading={cms.loading}
        error={cms.error}
        storageMode={cms.storageMode}
        authRequired={cms.authRequired}
        isUnlocked={cms.isUnlocked}
        onUnlock={cms.unlockAdmin}
        onLock={cms.lockAdmin}
        onRefresh={cms.refresh}
        onCreate={cms.createItem}
        onUpdate={cms.updateItem}
        onDelete={cms.deleteItem}
        onSeedDefaults={cms.seedDefaults}
        onBackToSite={navigateToSite}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-[#ff5fcf] selection:text-white flex flex-col font-sans">
      {/* Interactive Custom Cursor Follower */}
      <CursorEffect />

      {/* 1. Top Floating Navbar */}
      <Navbar onOpenBooking={handleOpenBooking} />

      {/* Main Content Sections */}
      <main className="flex-1">
        {/* 2. Hero Section (with Jobayer's portrait, arch gradient, stats & quotes) */}
        <Hero
          onOpenBooking={handleOpenBooking}
          onExplorePortfolio={handleExplorePortfolio}
        />

        {/* 2. My Projects (Portfolio showcase) */}
        <Portfolio
          projects={cms.content.projects}
          onSelectProject={(project) => setSelectedProject(project)}
          onOpenBooking={handleOpenBooking}
        />

        {/* 3. My Services (Rolling stack / deliverables) */}
        <Services
          services={cms.content.services}
          onSelectService={(service) => setSelectedService(service)}
        />

        {/* 4. My Work Experience Timeline (Matching reference layout) */}
        <Experience experiences={cms.content.experiences} />

        {/* 5. Why You Hire Me for Your Next Projects? (Cutout portrait + stats) */}
        <WhyHireMe onOpenBooking={handleOpenBooking} />

        {/* 8. Testimonials that Speak to My Results */}
        <Testimonials testimonials={cms.content.testimonials} />

        {/* 9. High-Energy Marquee Ticker Banner (Brand gradient) */}
        <MarqueeBanner />

        {/* 11. Live Embedded Facebook Posts */}
        <BlogSection onSelectPost={(post) => setSelectedPost(post)} />
      </main>

      {/* 12. Footer ("Let's Connect there") */}
      <Footer onOpenBooking={handleOpenBooking} onOpenAdmin={navigateToAdmin} />

      {/* Modals & Dialogs */}
      <BookingModal
        isOpen={isBookingOpen}
        initialEmail={bookingInitialEmail}
        onClose={() => setIsBookingOpen(false)}
      />

      <CaseStudyModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onOpenBooking={handleOpenBooking}
      />

      <ServiceModal
        service={selectedService}
        onClose={() => setSelectedService(null)}
        onOpenBooking={handleOpenBooking}
      />

      <BlogModal
        post={selectedPost}
        onClose={() => setSelectedPost(null)}
        onOpenBooking={handleOpenBooking}
      />
    </div>
  );
}
