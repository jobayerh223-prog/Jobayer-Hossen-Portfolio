import React, { useState } from 'react';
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

import { BookingModal } from './components/BookingModal.tsx';
import { CaseStudyModal } from './components/CaseStudyModal.tsx';
import { ServiceModal } from './components/ServiceModal.tsx';
import { BlogModal } from './components/BlogModal.tsx';

import { DEFAULT_SITE_CONTENT } from '../lib/defaultContent.ts';
import type { ProjectRecord } from './types/cms.ts';
import type { ServiceItem } from './data/portfolioData.ts';
import type { FacebookPostItem } from '../lib/facebookFeed.ts';

export default function App() {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingInitialEmail, setBookingInitialEmail] = useState('');

  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [selectedPost, setSelectedPost] = useState<FacebookPostItem | null>(null);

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

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-[#ff5fcf] selection:text-white flex flex-col font-sans">
      {/* Interactive Custom Cursor Follower */}
      <CursorEffect />

      {/* 1. Top Floating Navbar */}
      <Navbar onOpenBooking={handleOpenBooking} />

      {/* Main Content Sections */}
      <main className="flex-1">
        {/* Hero Section */}
        <Hero
          onOpenBooking={handleOpenBooking}
          onExplorePortfolio={handleExplorePortfolio}
        />

        {/* My Projects */}
        <Portfolio
          projects={DEFAULT_SITE_CONTENT.projects}
          onSelectProject={(project) => setSelectedProject(project)}
          onOpenBooking={handleOpenBooking}
        />

        {/* My Services */}
        <Services
          services={DEFAULT_SITE_CONTENT.services}
          onSelectService={(service) => setSelectedService(service)}
        />

        {/* My Work Experience */}
        <Experience experiences={DEFAULT_SITE_CONTENT.experiences} />

        {/* Why Hire Me */}
        <WhyHireMe onOpenBooking={handleOpenBooking} />

        {/* Testimonials */}
        <Testimonials testimonials={DEFAULT_SITE_CONTENT.testimonials} />

        {/* Marquee Ticker Banner */}
        <MarqueeBanner />

        {/* Latest from Facebook */}
        <BlogSection onSelectPost={(post) => setSelectedPost(post)} />
      </main>

      {/* Footer */}
      <Footer onOpenBooking={handleOpenBooking} />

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
