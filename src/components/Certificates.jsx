import React, { useState, useEffect } from "react";
import "./Certificates.css";
import useScrollAnimation from "../hooks/useScrollAnimation";
import FloatingDoodles from "./FloatingDoodles";
import { BadgeCheck, ExternalLink, Cpu } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";
import { renderIcon } from "../utils/iconMap";

// Helper to safely encode spaces and special chars in image paths
const encodeImagePath = (path) => {
  if (!path) return "";
  if (path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return encodeURI(path);
};

const Certificates = () => {
  useScrollAnimation();
  const { data } = usePortfolio();
  const certificates = (data.certificates || []).map((cert, idx) => ({
    ...cert,
    color: cert.color || "var(--color-primary)",
    nodeNum: String(idx + 1).padStart(2, "0"),
  }));

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [displayedIdx, setDisplayedIdx] = useState(0);
  const [isProjecting, setIsProjecting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);
  const [touchEndX, setTouchEndX] = useState(null);
  const rackRef = React.useRef(null);
  const isInitialMount = React.useRef(true);

  const safeSelectedIdx =
    certificates.length > 0 ? Math.min(selectedIdx, certificates.length - 1) : 0;
  const safeDisplayedIdx =
    certificates.length > 0 ? Math.min(displayedIdx, certificates.length - 1) : 0;
  const activeCert = certificates[safeDisplayedIdx] || null;

  // Prevent background scroll when preview modal is open
  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isModalOpen]);

  const handleSelectCert = (idx) => {
    if (idx === safeSelectedIdx || !certificates[idx]) return;
    setIsProjecting(true);
    setSelectedIdx(idx);

    setTimeout(() => {
      setDisplayedIdx(idx);
      setIsProjecting(false);
    }, 300);
  };

  const handlePrev = () => {
    if (certificates.length === 0) return;
    const prevIdx = safeSelectedIdx === 0 ? certificates.length - 1 : safeSelectedIdx - 1;
    handleSelectCert(prevIdx);
  };

  const handleNext = () => {
    if (certificates.length === 0) return;
    const nextIdx = safeSelectedIdx === certificates.length - 1 ? 0 : safeSelectedIdx + 1;
    handleSelectCert(nextIdx);
  };

  // Auto-scroll selected keycard horizontally inside rack ONLY on user interaction
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (rackRef.current) {
      const cards = rackRef.current.querySelectorAll(".keycard-slot");
      const selectedCard = cards[safeSelectedIdx];
      if (selectedCard) {
        const container = rackRef.current;
        const scrollLeft =
          selectedCard.offsetLeft -
          container.offsetWidth / 2 +
          selectedCard.offsetWidth / 2;
        container.scrollTo({ left: scrollLeft, behavior: "smooth" });
      }
    }
  }, [safeSelectedIdx]);

  const handleTouchStart = (e) => {
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (touchStartX === null || touchEndX === null) return;
    const distance = touchStartX - touchEndX;
    if (distance > 45) {
      handleNext();
    } else if (distance < -45) {
      handlePrev();
    }
    setTouchStartX(null);
    setTouchEndX(null);
  };

  const handleCredentialClick = (url) => {
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  if (!activeCert) return null;

  return (
    <section id="certificates" className="certificates" style={{ position: "relative" }}>
      <FloatingDoodles section="certificates" />
      <div className="container">
        <div className="section-header anim-rise">
          <h2>Certificates</h2>
          <p className="section-subtitle">
            Holographic Pedestal Projector &amp; Verification System
          </p>
        </div>

        <div className="certificates-projector-layout">
          {/* Left Column: Keycard Rack (Desktop Left / Mobile Bottom) */}
          <div className="keycard-rack-container anim-slide-right">
            <div className="keycard-rack-header-row">
              <span className="rack-title-text">KEYCARD ARCHIVE SLOTS</span>
              <span className="cert-counter-badge">
                {safeSelectedIdx + 1} / {certificates.length}
              </span>
            </div>
            <div className="keycard-rack" ref={rackRef}>
              {certificates.map((cert, idx) => {
                const isSelected = idx === safeSelectedIdx;
                return (
                  <button
                    key={cert.id || idx}
                    className={`keycard-slot ${isSelected ? "selected" : ""}`}
                    style={{ "--card-color": cert.color }}
                    onClick={() => handleSelectCert(idx)}
                    type="button"
                  >
                    <div className="keycard-chip">
                      <Cpu size={12} />
                    </div>
                    <div className="keycard-meta">
                      <span className="keycard-num">{cert.nodeNum}</span>
                      <span className="keycard-title">{cert.title}</span>
                    </div>
                    <div className="keycard-barcode"></div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Holographic Pedestal Screen (Desktop Right / Mobile Top) */}
          <div className="hologram-projector-container anim-slide-left">
            <div
              className={`projector-glass glass ${activeCert.image ? "clickable-projector" : ""}`}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onClick={() => {
                if (activeCert.image) {
                  setIsModalOpen(true);
                }
              }}
            >
              {isProjecting ? (
                <div className="hologram-boot">
                  <div className="hologram-wave"></div>
                  <span className="hologram-boot-text">FOCUSSING LENS...</span>
                </div>
              ) : (
                <div className="hologram-projection animate-crt-flicker">
                  <div className="projection-schematic"></div>
                  <div className="projection-scanline"></div>

                  <div className="projection-header">
                    <span className="node-num">[NODE_{activeCert.nodeNum}]</span>
                    <span className="node-status">SECURE DECRYPT</span>
                  </div>

                  <div className="projection-details">
                    {activeCert.image ? (
                      <div className="projection-image-wrapper">
                        <img
                          src={encodeImagePath(activeCert.image)}
                          alt={activeCert.title}
                          className="projection-cert-image"
                        />
                        <div className="projection-image-overlay"></div>
                        <div className="projection-image-hint">
                          <span>DECRYPT VISUAL</span>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="projection-icon-orb"
                        style={{
                          borderColor: activeCert.color,
                          color: activeCert.color,
                          boxShadow: `0 0 15px ${activeCert.color}15`,
                        }}
                      >
                        {renderIcon(activeCert.iconName || "Award", 20)}
                      </div>
                    )}

                    <div className="projection-text-content">
                      <h3 className="projection-title" style={{ color: activeCert.color }}>
                        {(activeCert.title || "").toUpperCase()}
                      </h3>
                      <p className="projection-issuer">
                        ISSUER: {(activeCert.issuer || "").toUpperCase()}
                      </p>
                      <p className="projection-date">
                        TIMESTAMP: {(activeCert.date || "").toUpperCase()}
                      </p>
                      <div className="projection-hash">
                        HASH: <code>{activeCert.hash}</code>
                      </div>
                    </div>
                  </div>

                  <div className="projection-action">
                    {activeCert.credentialUrl ? (
                      <button
                        className="verify-action-btn"
                        style={{ "--accent": activeCert.color }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCredentialClick(activeCert.credentialUrl);
                        }}
                      >
                        <ExternalLink size={12} />
                        <span>VERIFY SIGNATURE</span>
                      </button>
                    ) : (
                      <div className="verify-signed-badge">
                        <BadgeCheck size={12} />
                        <span>LOCAL SYSTEM VERIFIED</span>
                      </div>
                    )}
                  </div>

                  {/* Mobile Projector Quick Nav */}
                  <div
                    className="mobile-projector-nav"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button type="button" className="proj-nav-btn" onClick={handlePrev}>
                      &larr; PREV
                    </button>
                    <div className="proj-nav-dots">
                      {certificates.map((_, i) => (
                        <span
                          key={i}
                          className={`proj-dot ${i === safeSelectedIdx ? "active" : ""}`}
                          onClick={() => handleSelectCert(i)}
                        />
                      ))}
                    </div>
                    <button type="button" className="proj-nav-btn" onClick={handleNext}>
                      NEXT &rarr;
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="projector-emitter-base">
              <div className="emitter-lens"></div>
              <div className="emitter-beams"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Certificate Lightbox Modal */}
      {isModalOpen && activeCert.image && (
        <div className="cert-lightbox-modal" onClick={() => setIsModalOpen(false)}>
          <div className="cert-lightbox-content-box">
            <div
              className="cert-lightbox-display-area"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cert-lightbox-polaroid">
                <div className="cert-lightbox-image-container">
                  <img
                    src={encodeImagePath(activeCert.image)}
                    alt={activeCert.title}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.target.style.opacity = "0.7";
                    }}
                  />
                </div>
                <div className="cert-lightbox-caption">
                  <h3 className="cert-lightbox-title">
                    {(activeCert.title || "").toUpperCase()}
                  </h3>
                  <p className="cert-lightbox-subtitle">
                    ISSUED BY: {(activeCert.issuer || "").toUpperCase()}
                  </p>
                  <div className="cert-lightbox-hash">
                    HASH: <code>{activeCert.hash}</code>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Certificates;
