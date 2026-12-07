import React, { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Projects from "./components/Projects";
import Achievements from "./components/Achievements";
import Certificates from "./components/Certificates";
import ExtraCurricular from "./components/ExtraCurricular";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Chatbot from "./components/Chatbot";
import AdminStudio from "./components/AdminStudio";
import { PortfolioProvider } from "./context/PortfolioContext";
import "./App.css";

const ADMIN_ROUTE_SLUG = "/abdi-studio";

function isAdminLocation() {
  if (typeof window === "undefined") return false;
  const pathname = window.location.pathname.replace(/\/+$/, "").toLowerCase();
  const hash = window.location.hash.replace(/^#/, "").replace(/\/+$/, "").toLowerCase();
  return pathname === ADMIN_ROUTE_SLUG || hash === ADMIN_ROUTE_SLUG;
}

function PortfolioShell() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isAdminView, setIsAdminView] = useState(isAdminLocation);

  // Listen for hash/history route changes
  useEffect(() => {
    const syncRoute = () => setIsAdminView(isAdminLocation());
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
    };
  }, []);

  // Scroll to top on initial page load / refresh
  useEffect(() => {
    if (isAdminView) return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const timer = setTimeout(() => {
      window.scrollTo(0, 0);
    }, 40);
    return () => clearTimeout(timer);
  }, [isAdminView]);

  const handleExitAdmin = () => {
    if (window.location.pathname.toLowerCase().includes(ADMIN_ROUTE_SLUG)) {
      window.history.pushState({}, "", "/");
    } else {
      window.location.hash = "";
    }
    setIsAdminView(false);
  };

  if (isAdminView) {
    return <AdminStudio onExit={handleExitAdmin} />;
  }

  return (
    <div className="App">
      {/* ── Global SVG Filters (referenced by CSS filter: url(#id)) ── */}
      <svg
        style={{
          position: "absolute",
          width: 0,
          height: 0,
          pointerEvents: "none",
          overflow: "hidden",
        }}
        aria-hidden="true"
      >
        <defs>
          {/* Liquid glass displacement — used by navbar & chatbot window */}
          <filter id="container-glass" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.008 0.008"
              numOctaves="2"
              seed="92"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="0.02" result="blur" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="blur"
              scale="77"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
          {/* Gooey pill — used by chatbot FAB */}
          <filter id="chatbot-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <Navbar />
      <main>
        <Hero />
        <About />
        <Projects />
        <Achievements />
        <Certificates />
        <ExtraCurricular />
        <Contact />
      </main>
      <Footer />
      <Chatbot isOpen={isChatOpen} setIsOpen={setIsChatOpen} />
    </div>
  );
}

function App() {
  return (
    <PortfolioProvider>
      <PortfolioShell />
    </PortfolioProvider>
  );
}

export default App;
