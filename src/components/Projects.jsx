import React, { useState, useRef } from "react";
import "./Projects.css";
import useScrollAnimation from "../hooks/useScrollAnimation";
import FloatingDoodles from "./FloatingDoodles";
import { Github, Cpu, Play, CircleAlert, ChevronLeft, ChevronRight } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";

const Projects = () => {
  useScrollAnimation();
  const { data } = usePortfolio();
  const projects = data.projects || [];
  const rackRef = useRef(null);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [displayedIdx, setDisplayedIdx] = useState(0);
  const [isInserting, setIsInserting] = useState(false);

  const safeSelectedIdx = projects.length > 0 ? Math.min(selectedIdx, projects.length - 1) : 0;
  const safeDisplayedIdx = projects.length > 0 ? Math.min(displayedIdx, projects.length - 1) : 0;
  const activeProject = projects[safeDisplayedIdx] || null;

  const handleSelectProject = (idx) => {
    if (idx === safeSelectedIdx || !projects[idx]) return;
    setIsInserting(true);
    setSelectedIdx(idx);

    setTimeout(() => {
      setDisplayedIdx(idx);
      setIsInserting(false);
    }, 380);
  };

  const handlePrev = () => {
    if (projects.length === 0) return;
    const prevIdx = safeSelectedIdx === 0 ? projects.length - 1 : safeSelectedIdx - 1;
    handleSelectProject(prevIdx);
  };

  const handleNext = () => {
    if (projects.length === 0) return;
    const nextIdx = safeSelectedIdx === projects.length - 1 ? 0 : safeSelectedIdx + 1;
    handleSelectProject(nextIdx);
  };

  if (!activeProject) return null;

  return (
    <section id="projects" className="projects" style={{ position: "relative" }}>
      <FloatingDoodles section="projects" />
      <div className="container">
        <div className="section-header anim-rise">
          <h2>Featured Projects</h2>
          <p className="section-subtitle">Tactile Cartridge Console &amp; Arcade Browser</p>
        </div>

        <div className="projects-arcade-layout">
          {/* Left Side: Cartridge Rack (Desktop Left / Mobile Bottom) */}
          <div className="cartridge-rack-container anim-slide-left">
            <div className="rack-header-row">
              <h3 className="rack-title">Game Cartridge Rack</h3>
              <span className="rack-counter-badge">
                {safeSelectedIdx + 1} / {projects.length}
              </span>
            </div>
            <div className="cartridge-rack" ref={rackRef}>
              {projects.map((proj, idx) => {
                const isSelected = idx === safeSelectedIdx;
                return (
                  <button
                    key={proj.id || idx}
                    className={`project-cartridge ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelectProject(idx)}
                    type="button"
                    aria-label={`Select ${proj.title}`}
                  >
                    <div className="cartridge-sticker">
                      <div className="sticker-header">
                        <span>ABDI_SYSTEM</span>
                        <Cpu size={10} />
                      </div>
                      <div className="sticker-title">{proj.title}</div>
                      <div className="sticker-footer">
                        <span>{proj.genre}</span>
                      </div>
                    </div>
                    <div className="cartridge-ridge-pattern"></div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Side: Arcade Cabinet Screen (Desktop Right / Mobile Top) */}
          <div className="arcade-cabinet-container anim-slide-right">
            <div className="cabinet-bezel glass">
              <div className="crt-screen">
                <div className="crt-scanlines"></div>
                <div className="crt-glare"></div>

                {isInserting ? (
                  <div className="crt-boot-screen">
                    <div className="boot-spinner"></div>
                    <span className="boot-text">LOADING ROM...</span>
                  </div>
                ) : (
                  <div className="crt-project-content animate-fade-in">
                    <div className="project-display-header">
                      <span className="genre-tag">{activeProject.genre}</span>
                      <span className="rom-size-tag">ROM: {activeProject.romSize}</span>
                    </div>

                    <h3 className="project-display-title">
                      {(activeProject.title || "").toUpperCase()}
                    </h3>

                    <p className="project-display-desc">{activeProject.description}</p>

                    <div className="project-display-tech">
                      {(activeProject.tech || []).map((t, i) => (
                        <span key={i} className="display-tech-tag">
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="project-display-links">
                      <a
                        href={activeProject.github || "#"}
                        className="display-btn btn-git glass-subtle"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Github size={14} />
                        <span>SOURCE CODE</span>
                      </a>

                      {activeProject.demo && activeProject.demo !== "#" ? (
                        <a
                          href={activeProject.demo}
                          className="display-btn btn-play"
                          style={{ background: activeProject.color || "#3b82f6" }}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Play size={14} />
                          <span>RUN DEMO</span>
                        </a>
                      ) : (
                        <div className="display-btn btn-offline glass-subtle">
                          <CircleAlert size={14} />
                          <span>OFFLINE ROM</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile Arcade Cabinet Nav Buttons */}
              <div className="mobile-arcade-nav">
                <button
                  type="button"
                  className="arcade-nav-btn"
                  onClick={handlePrev}
                  aria-label="Previous ROM"
                >
                  <ChevronLeft size={14} /> PREV ROM
                </button>
                <div className="arcade-nav-rom-dots">
                  {projects.map((_, i) => (
                    <span
                      key={i}
                      className={`rom-dot ${i === safeSelectedIdx ? "active" : ""}`}
                      onClick={() => handleSelectProject(i)}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="arcade-nav-btn"
                  onClick={handleNext}
                  aria-label="Next ROM"
                >
                  NEXT ROM <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {/* Console Slot Visualizer */}
            <div className="console-cartridge-slot">
              <div className="slot-opening">
                <div className={`slot-door ${isInserting ? "open" : ""}`}></div>
              </div>
              <span className="slot-label">INSERT CARTRIDGE TO PLAY</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Projects;
