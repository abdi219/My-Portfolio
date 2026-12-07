import React, { useState, useEffect, useRef } from "react";
import "./Navbar.css";
import ThemeToggle from "./ThemeToggle";
import useSlidingPill from "../hooks/useSlidingPill";

const NAV_LINKS = [
  { name: "Home", href: "#home", id: "home" },
  { name: "About", href: "#about", id: "about" },
  { name: "Projects", href: "#projects", id: "projects" },
  { name: "Achievements", href: "#achievements", id: "achievements" },
  { name: "Certificates", href: "#certificates", id: "certificates" },
  { name: "Events", href: "#extracurricular", id: "extracurricular" },
  { name: "Contact", href: "#contact", id: "contact" },
];

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNavIdx, setActiveNavIdx] = useState(0);
  const lockScrollSpyUntil = useRef(0);
  const navListRef = useRef(null);

  const navPill = useSlidingPill(navListRef, activeNavIdx, NAV_LINKS.length);

  // Scroll shadow + Scroll-spy to glide active navbar pill as user scrolls sections
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 50);

      if (Date.now() < lockScrollSpyUntil.current) return;

      const probeY = y + window.innerHeight * 0.3;
      let currentIdx = 0;

      for (let i = 0; i < NAV_LINKS.length; i++) {
        const el = document.getElementById(NAV_LINKS[i].id);
        if (el && el.offsetTop <= probeY) {
          currentIdx = i;
        }
      }
      setActiveNavIdx(currentIdx);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNavClick = (e, idx = 0) => {
    e.preventDefault();
    const href = e.currentTarget.getAttribute("href");
    const section = document.querySelector(href);
    setActiveNavIdx(idx);
    lockScrollSpyUntil.current = Date.now() + 850;

    if (section) {
      let offset = 80;
      if (href === "#achievements") offset = 40;
      if (href === "#certificates") offset = 40;
      if (href === "#contact") offset = 10;
      if (href === "#extracurricular") offset = 45;
      if (href === "#projects") offset = 50;
      if (window.innerWidth < 768) offset = 60;
      const offsetTop = section.offsetTop - offset;
      window.scrollTo({ top: offsetTop, behavior: "smooth" });
      setMobileMenuOpen(false);
    }
  };

  // Prevent background scroll and hide floating widgets when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
      document.body.classList.add("nav-menu-open");
    } else {
      document.body.style.overflow = "";
      document.body.classList.remove("nav-menu-open");
    }
    return () => {
      document.body.style.overflow = "";
      document.body.classList.remove("nav-menu-open");
    };
  }, [mobileMenuOpen]);

  return (
    <>
      <nav className={`navbar ${scrolled ? "scrolled" : ""}`}>
        <a href="#home" className="logo" onClick={(e) => handleNavClick(e, 0)}>
          <span className="logo-text">ABDULLAH //</span>
        </a>

        {/* Desktop Navigation Links with Smooth Gliding Active & Hover Pill */}
        <ul
          className="nav-links desktop-nav-links gliding-pill-host"
          ref={navListRef}
          onMouseLeave={navPill.handleContainerLeave}
        >
          <span
            className="gliding-pill-hover nav-glide-hover"
            style={navPill.hoverPillStyle}
            aria-hidden="true"
          />
          <span
            className="gliding-pill-active nav-glide-active"
            style={navPill.activePillStyle}
            aria-hidden="true"
          />
          {NAV_LINKS.map((link, index) => (
            <li
              key={link.id}
              data-pill-idx={index}
              onMouseEnter={() => navPill.handleItemEnter(index)}
            >
              <a
                href={link.href}
                className={activeNavIdx === index ? "active" : ""}
                onClick={(e) => handleNavClick(e, index)}
              >
                {link.name}
              </a>
            </li>
          ))}
        </ul>

        <div className="nav-actions">
          <ThemeToggle />
          <button
            className={`mobile-menu-btn ${mobileMenuOpen ? "open" : ""}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </nav>

      {/* Fullscreen Mobile Navigation Overlay (100% Screen Coverage) */}
      <div
        className={`mobile-nav-overlay ${mobileMenuOpen ? "active" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
      >
        <ul className="mobile-nav-list" onClick={(e) => e.stopPropagation()}>
          {NAV_LINKS.map((link, index) => (
            <li key={link.id} style={{ transitionDelay: `${index * 0.04}s` }}>
              <a href={link.href} onClick={(e) => handleNavClick(e, index)}>
                <span className="mobile-nav-index">0{index + 1}</span>
                <span className="mobile-nav-title">{link.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
};

export default Navbar;
