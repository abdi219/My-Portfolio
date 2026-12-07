import React, { useState, useEffect, useCallback } from "react";
import "./Achievements.css";
import useScrollAnimation from "../hooks/useScrollAnimation";
import FloatingDoodles from "./FloatingDoodles";
import {
  ChevronLeft,
  ChevronRight,
  Building2,
  Maximize2,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";
import { renderIcon } from "../utils/iconMap";

// Helper to safely encode spaces in image paths without corrupting data URLs
const encodeImagePath = (path) => {
  if (!path) return "";
  if (path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return encodeURI(path);
};

const Achievements = () => {
  useScrollAnimation();
  const { data } = usePortfolio();
  const achievementsData = data.achievements || [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [touchStartX, setTouchStartX] = useState(null);
  const [touchEndX, setTouchEndX] = useState(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const storyStripRef = React.useRef(null);
  const isInitialMount = React.useRef(true);

  const updateStripScrollState = useCallback(() => {
    const el = storyStripRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 6);
  }, []);

  useEffect(() => {
    updateStripScrollState();
    const timer = setTimeout(updateStripScrollState, 120);
    window.addEventListener("resize", updateStripScrollState);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updateStripScrollState);
    };
  }, [updateStripScrollState, achievementsData.length]);

  const nudgeStoryStrip = (direction) => {
    const el = storyStripRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 180, behavior: "smooth" });
  };

  const safeIndex =
    achievementsData.length > 0 ? Math.min(activeIndex, achievementsData.length - 1) : 0;
  const activeItem = achievementsData[safeIndex] || null;

  const handlePrev = useCallback(
    (e) => {
      if (e) e.stopPropagation();
      if (achievementsData.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + achievementsData.length) % achievementsData.length);
      setImageLoading(true);
    },
    [achievementsData.length]
  );

  const handleNext = useCallback(
    (e) => {
      if (e) e.stopPropagation();
      if (achievementsData.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % achievementsData.length);
      setImageLoading(true);
    },
    [achievementsData.length]
  );

  // Auto-scroll selected bubble horizontally inside story strip ONLY on user interaction
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (storyStripRef.current) {
      const bubbles = storyStripRef.current.querySelectorAll(".story-item");
      const selectedBubble = bubbles[safeIndex];
      if (selectedBubble) {
        const container = storyStripRef.current;
        const scrollLeft =
          selectedBubble.offsetLeft -
          container.offsetWidth / 2 +
          selectedBubble.offsetWidth / 2;
        container.scrollTo({ left: scrollLeft, behavior: "smooth" });
      }
    }
  }, [safeIndex]);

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

  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsModalOpen(false);
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen, handlePrev, handleNext]);

  // Prevent background scroll when modal is open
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

  if (!activeItem) return null;

  return (
    <section id="achievements" className="achievements" style={{ position: "relative" }}>
      <FloatingDoodles section="achievements" />
      <div className="container">
        {/* Section Header */}
        <div className="section-header anim-rise">
          <h2>Achievements &amp; Hackathons</h2>
          <p className="section-subtitle">
            Leadership Appointments, Global AI Hackathons &amp; Industry Milestones
          </p>
        </div>

        {/* Story / Quick Selector Bubbles Strip - Static anim-rise wrapper prevents React re-renders from wiping .visible on mobile */}
        <div className="anim-rise">
          <div
            className={`post-story-strip-wrap ${canScrollLeft ? "can-scroll-left" : ""} ${canScrollRight ? "can-scroll-right" : ""}`}
          >
            {canScrollLeft && (
              <button
                type="button"
                className="story-scroll-hint hint-left"
                onClick={() => nudgeStoryStrip(-1)}
                aria-label="Scroll achievements left"
              >
                <ChevronLeft size={14} />
              </button>
            )}

            <div
              className="post-story-strip"
              ref={storyStripRef}
              onScroll={updateStripScrollState}
            >
              {achievementsData.map((item, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={item.id || idx}
                    className={`story-item ${isSelected ? "selected" : ""}`}
                    onClick={() => {
                      setActiveIndex(idx);
                      setImageLoading(true);
                    }}
                    aria-label={`View ${item.title}`}
                  >
                    <div className="story-avatar-ring">
                      <div className="story-avatar-icon-wrap">
                        {renderIcon(item.iconName || "Trophy", 22)}
                      </div>
                    </div>
                    <span className="story-title-label">{item.bubbleLabel}</span>
                  </button>
                );
              })}
            </div>

            {canScrollRight && (
              <button
                type="button"
                className="story-scroll-hint hint-right"
                onClick={() => nudgeStoryStrip(1)}
                aria-label="Scroll achievements right"
              >
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Main Side-by-Side Instagram/Dossier Card */}
        <div className="post-card-container anim-slide-right">
          <div
            className="post-card glass"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {/* Left Column: Photo / Certificate Canvas */}
            <div
              className="post-media-column"
              onClick={() => {
                setIsModalOpen(true);
                setImageLoading(true);
              }}
            >
              <div className="post-image-canvas">
                <img
                  key={`img-${activeItem.id || safeIndex}`}
                  src={encodeImagePath(activeItem.image)}
                  alt={activeItem.title}
                  className="post-main-img post-fade-in"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.target.style.opacity = "0.7";
                  }}
                />
              </div>
              <div className="post-media-overlay">
                <div className="post-inspect-floating-pill">
                  <Maximize2 size={13} />
                  <span>Inspect Document</span>
                </div>
                <div className="post-mobile-slide-pill">
                  {safeIndex + 1} / {achievementsData.length}
                </div>
              </div>
            </div>

            {/* Right Column: Post Details Feed */}
            <div className="post-details-column">
              {/* Post Header */}
              <div className="post-author-header" key={`hdr-${activeItem.id || safeIndex}`}>
                <div className="post-author-left">
                  <div className="post-author-avatar">
                    <Building2 size={15} />
                  </div>
                  <div className="post-author-info">
                    <div className="post-author-name-row">
                      <span className="post-author-name">{activeItem.issuer}</span>
                      <ShieldCheck size={14} className="verified-badge-icon" />
                    </div>
                    <span className="post-author-date">{activeItem.date}</span>
                  </div>
                </div>

                <span className="post-badge-pill">{activeItem.categoryLabel}</span>
              </div>

              {/* Post Body Content */}
              <div className="post-content-body" key={`body-${activeItem.id || safeIndex}`}>
                <div className="post-title-group">
                  <h3 className="post-title">{activeItem.title}</h3>
                  <div className="post-highlight-strip">
                    <span>{activeItem.highlight}</span>
                  </div>
                </div>

                <p className="post-description">{activeItem.description}</p>

                <div className="post-meta-bottom-group">
                  <div className="post-verification-tag">
                    <CheckCircle2 size={13} className="check-icon" />
                    <span>{activeItem.verification}</span>
                  </div>

                  {/* Hashtags */}
                  <div className="post-hashtags-row">
                    {(activeItem.tags || []).map((tag, idx) => (
                      <span key={idx} className="post-tag">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Post Action Footer */}
              <div className="post-action-footer">
                <div className="post-counter-text">
                  <span>
                    {String(safeIndex + 1).padStart(2, "0")} /{" "}
                    {String(achievementsData.length).padStart(2, "0")}
                  </span>
                </div>

                <div className="post-nav-actions">
                  <button
                    className="post-inspect-btn"
                    onClick={() => {
                      setIsModalOpen(true);
                      setImageLoading(true);
                    }}
                  >
                    <Maximize2 size={13} />
                    <span>Inspect</span>
                  </button>

                  <div className="post-arrows-wrap">
                    <button
                      className="post-arrow-btn"
                      onClick={handlePrev}
                      aria-label="Previous achievement"
                      title="Previous"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      className="post-arrow-btn"
                      onClick={handleNext}
                      aria-label="Next achievement"
                      title="Next"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Certificate Lightbox Modal - Click anywhere outside to dismiss */}
      {isModalOpen && (
        <div className="achieve-inspect-modal" onClick={() => setIsModalOpen(false)}>
          <div className="achieve-inspect-content-box" onClick={(e) => e.stopPropagation()}>
            <div className="achieve-inspect-dossier-card">
              <div className="achieve-inspect-image-container">
                {imageLoading && (
                  <div className="achieve-inspect-spinner-wrap">
                    <div className="achieve-inspect-spinner"></div>
                  </div>
                )}
                <img
                  src={encodeImagePath(activeItem.image)}
                  alt={activeItem.title}
                  className={`achieve-inspect-img ${imageLoading ? "" : "loaded"}`}
                  loading="lazy"
                  decoding="async"
                  onLoad={() => setImageLoading(false)}
                  onError={(e) => {
                    setImageLoading(false);
                    e.target.style.opacity = "0.7";
                  }}
                />
              </div>

              <div className="achieve-inspect-footer-bar">
                <div className="achieve-inspect-meta-left">
                  <h3 className="achieve-inspect-title">{activeItem.title}</h3>
                  <p className="achieve-inspect-subtitle">
                    {activeItem.issuer} • {activeItem.date}
                  </p>
                </div>
                <div className="achieve-inspect-badge-pill">
                  <ShieldCheck size={13} className="inspect-verified-icon" />
                  <span>{activeItem.verification}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Achievements;
