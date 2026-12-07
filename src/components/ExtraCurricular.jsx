import React, { useState, useEffect } from "react";
import "./ExtraCurricular.css";
import useScrollAnimation from "../hooks/useScrollAnimation";
import FloatingDoodles from "./FloatingDoodles";
import { ChevronLeft, ChevronRight, Calendar, FolderOpen } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";

// Helper to encode spaces and special characters in image paths
const encodeImagePath = (path) => {
  if (!path) return "";
  if (path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return encodeURI(path);
};

const ExtraCurricular = () => {
  useScrollAnimation();
  const { data } = usePortfolio();
  const events = data.extracurricular || [];

  const [activeFilter] = useState("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeEventId, setActiveEventId] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [imageLoading, setImageLoading] = useState(true);

  const filteredEvents =
    activeFilter === "all"
      ? events
      : events.filter((e) => e.category === activeFilter);

  const safeActiveIndex =
    filteredEvents.length > 0 ? Math.min(activeIndex, filteredEvents.length - 1) : 0;

  const activeEvent = activeEventId
    ? events.find((e) => (e.id || e.title) === activeEventId) || null
    : null;

  // Reset image loading state when active index or active event changes
  useEffect(() => {
    setImageLoading(true);
  }, [activeImageIdx, activeEventId]);

  // Reset active image index whenever the active event changes
  useEffect(() => {
    setActiveImageIdx(0);
  }, [safeActiveIndex]);

  // Prevent background scroll when preview lightbox is open
  useEffect(() => {
    if (activeEvent) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeEvent]);

  // Slideshow effect: cycle through images of active card every 3 seconds (pauses when preview modal is open)
  useEffect(() => {
    if (filteredEvents.length === 0) return;
    if (activeEvent !== null) return;

    const interval = setInterval(() => {
      const currentEvent = filteredEvents[safeActiveIndex];
      if (!currentEvent || !currentEvent.images || currentEvent.images.length === 0) return;

      setActiveImageIdx((prev) => {
        if (prev >= currentEvent.images.length - 1) {
          return 0;
        }
        return prev + 1;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [safeActiveIndex, filteredEvents, activeEvent]);

  const openLightbox = (eventObj) => {
    if (eventObj) {
      setActiveEventId(eventObj.id || eventObj.title);
      setActiveImageIdx(0);
    }
  };

  const closeLightbox = () => {
    setActiveEventId(null);
  };

  const nextImage = (e) => {
    e.stopPropagation();
    if (!activeEvent || !activeEvent.images?.length) return;
    setActiveImageIdx((prev) => (prev + 1) % activeEvent.images.length);
  };

  const prevImage = (e) => {
    e.stopPropagation();
    if (!activeEvent || !activeEvent.images?.length) return;
    setActiveImageIdx(
      (prev) => (prev - 1 + activeEvent.images.length) % activeEvent.images.length
    );
  };

  const [touchStartX, setTouchStartX] = useState(null);
  const [touchEndX, setTouchEndX] = useState(null);

  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    const N = filteredEvents.length;
    if (N === 0) return;
    setActiveIndex((prev) => (prev - 1 + N) % N);
  };

  const handleNext = (e) => {
    if (e) e.stopPropagation();
    const N = filteredEvents.length;
    if (N === 0) return;
    setActiveIndex((prev) => (prev + 1) % N);
  };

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

  const handleCardClick = (idx) => {
    if (idx === safeActiveIndex) {
      openLightbox(filteredEvents[idx]);
    } else {
      setActiveIndex(idx);
    }
  };

  const getCategoryLabel = (category) => {
    switch (category) {
      case "hackathon":
        return "Hackathon";
      case "tour":
        return "Industrial Tour";
      case "open_source":
        return "Open Source";
      case "mentorship":
        return "Mentorship";
      case "workshop":
        return "AI Workshop";
      default:
        return "Activity";
    }
  };

  const getCardClassAndStyle = (idx) => {
    const N = filteredEvents.length;
    if (N === 0) return { className: "carousel-card hidden", style: {} };
    if (N === 1) {
      return {
        className: "carousel-card active",
        style: { transform: "translateX(0) scale(1)", zIndex: 10, opacity: 1 },
      };
    }

    let diff = idx - safeActiveIndex;
    while (diff < -N / 2) diff += N;
    while (diff > N / 2) diff -= N;

    let style = {};
    let className = "carousel-card";

    if (diff === 0) {
      className += " active";
      style = {
        transform: "translateX(0) scale(1)",
        zIndex: 10,
        opacity: 1,
        pointerEvents: "auto",
      };
    } else if (diff === -1 || (diff === N - 1 && N === 2)) {
      className += " prev";
      style = {
        transform: "translateX(-48%) scale(0.82)",
        zIndex: 5,
        opacity: 0.45,
        pointerEvents: "auto",
      };
    } else if (diff === 1 || (diff === -(N - 1) && N === 2)) {
      className += " next";
      style = {
        transform: "translateX(48%) scale(0.82)",
        zIndex: 5,
        opacity: 0.45,
        pointerEvents: "auto",
      };
    } else {
      className += " far";
      style = {
        transform: `translateX(${diff > 0 ? 80 : -80}%) scale(0.65)`,
        zIndex: 1,
        opacity: 0,
        pointerEvents: "none",
      };
    }
    return { className, style };
  };

  if (filteredEvents.length === 0) return null;

  return (
    <section id="extracurricular" className="extracurricular" style={{ position: "relative" }}>
      <FloatingDoodles section="extracurricular" />
      <div className="container">
        <div className="section-header anim-rise">
          <h2>Extra-curricular Activities</h2>
          <p className="section-subtitle">
            Chronological Tech Milestones, Competitions &amp; Events
          </p>
        </div>

        {/* 3D Coverflow Slider Container */}
        <div className="activity-carousel-container anim-slide-right">
          {filteredEvents.length > 1 && (
            <button
              className="carousel-nav-arrow arrow-left"
              onClick={handlePrev}
              aria-label="Previous slide"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          <div
            className="activity-carousel-viewport"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="activity-carousel-track">
              {filteredEvents.map((event, idx) => {
                const { className, style } = getCardClassAndStyle(idx);
                const isActive = idx === safeActiveIndex;
                const images = event.images?.length ? event.images : [event.coverImage];
                const safeImgIdx = Math.min(activeImageIdx, Math.max(0, images.length - 1));
                const currentSrc = isActive
                  ? images[safeImgIdx] || event.coverImage
                  : event.coverImage || images[0];

                return (
                  <div
                    key={event.id || idx}
                    className={className}
                    style={style}
                    onClick={() => handleCardClick(idx)}
                  >
                    <div className="activity-card-inner square-card">
                      <div className="activity-card-image-wrapper">
                        <img
                          key={isActive ? safeImgIdx : "cover"}
                          src={encodeImagePath(currentSrc)}
                          alt={event.title}
                          loading="lazy"
                          className="activity-slide-image"
                          onError={(e) => {
                            e.target.style.display = "none";
                            if (e.target.parentElement) {
                              e.target.parentElement.classList.add("image-error-fallback");
                            }
                          }}
                        />
                        <div className="activity-card-shadow-overlay"></div>
                      </div>

                      <div className="activity-card-overlay-header">
                        <span className="activity-card-date">
                          <Calendar size={10} />
                          <span>{event.date}</span>
                        </span>
                        <span className={`activity-card-badge badge-${event.category}`}>
                          <FolderOpen size={10} />
                          <span>{getCategoryLabel(event.category).toUpperCase()}</span>
                        </span>
                      </div>

                      <div className="activity-card-overlay-content">
                        <h3 className="activity-card-title">{event.title}</h3>
                        <p className="activity-card-subtitle">{event.subtitle}</p>

                        {isActive && images.length > 0 && (
                          <div className="activity-card-dots animate-fade-in">
                            {images.map((_, dotIdx) => (
                              <span
                                key={dotIdx}
                                className={`activity-card-dot ${dotIdx === safeImgIdx ? "active" : ""}`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {filteredEvents.length > 1 && (
            <button
              className="carousel-nav-arrow arrow-right"
              onClick={handleNext}
              aria-label="Next slide"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>

        {/* Carousel Direct Jump Pagination Nodes */}
        {filteredEvents.length > 1 && (
          <div className="carousel-pagination anim-rise">
            {filteredEvents.map((event, idx) => (
              <button
                key={event.id || idx}
                className={`pagination-node ${idx === safeActiveIndex ? "active" : ""}`}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to event ${idx + 1}`}
              >
                <span className="pagination-node-number">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="pagination-node-title">{event.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Expanded Image Stack Lightbox Modal */}
      {activeEvent && (
        <div className="lightbox-modal" onClick={closeLightbox}>
          <div className="lightbox-content-box">
            <button
              className="lightbox-nav-btn nav-left"
              onClick={(e) => {
                e.stopPropagation();
                prevImage(e);
              }}
              aria-label="Previous image"
            >
              <ChevronLeft size={36} />
            </button>

            <div className="lightbox-display-area" onClick={(e) => e.stopPropagation()}>
              <div className="lightbox-polaroid">
                <div className="lightbox-image-container">
                  {imageLoading && (
                    <div className="lightbox-image-loader">
                      <div className="lightbox-image-spinner"></div>
                    </div>
                  )}
                  <img
                    key={activeImageIdx}
                    src={encodeImagePath(
                      activeEvent.images?.[activeImageIdx] || activeEvent.coverImage
                    )}
                    alt={`${activeEvent.title} - Photo ${activeImageIdx + 1}`}
                    className={`lightbox-active-image ${imageLoading ? "" : "loaded"}`}
                    loading="lazy"
                    decoding="async"
                    onLoad={() => setImageLoading(false)}
                    onError={(e) => {
                      setImageLoading(false);
                      e.target.style.opacity = "0.7";
                    }}
                  />
                </div>
                <div className="lightbox-caption">
                  <h3 className="lightbox-title">{activeEvent.title}</h3>
                  <p className="lightbox-subtitle">{activeEvent.subtitle}</p>
                  <div className="lightbox-photo-counter">
                    Photo {activeImageIdx + 1} of {activeEvent.images?.length || 1}
                  </div>
                </div>

                {activeEvent.images && activeEvent.images.length > 1 && (
                  <div className="lightbox-thumbnails">
                    {activeEvent.images.map((imgUrl, tIdx) => (
                      <button
                        key={tIdx}
                        className={`lightbox-thumb-btn ${tIdx === activeImageIdx ? "active" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImageIdx(tIdx);
                        }}
                        aria-label={`Jump to photo ${tIdx + 1}`}
                      >
                        <img
                          src={encodeImagePath(imgUrl)}
                          alt="Thumbnail"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.target.style.display = "none";
                          }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              className="lightbox-nav-btn nav-right"
              onClick={(e) => {
                e.stopPropagation();
                nextImage(e);
              }}
              aria-label="Next image"
            >
              <ChevronRight size={36} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default ExtraCurricular;
