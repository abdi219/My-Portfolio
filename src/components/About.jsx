import React, { useState, useMemo, useRef } from "react";
import "./About.css";
import useScrollAnimation from "../hooks/useScrollAnimation";
import useSlidingPill from "../hooks/useSlidingPill";
import FloatingDoodles from "./FloatingDoodles";
import { User, Cpu, TerminalSquare } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";
import { renderIcon } from "../utils/iconMap";

const encodeImagePath = (path) => {
  if (!path) return "";
  if (path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return encodeURI(path);
};

const About = () => {
  useScrollAnimation();
  const { data } = usePortfolio();
  const about = data.about;

  const [activeTab, setActiveTab] = useState("overview");
  const [mobileSegment, setMobileSegment] = useState("profile");
  const [selectedSkillName, setSelectedSkillName] = useState(
    about.skills?.[0]?.name || ""
  );

  const skills = useMemo(() => about.skills || [], [about.skills]);
  const selectedSkillIdx = Math.max(
    0,
    skills.findIndex((s) => s.name === selectedSkillName)
  );
  const selectedSkill = skills[selectedSkillIdx] || skills[0] || null;
  const diagnosticLogs = about.diagnosticLogs || [];

  const desktopTabsRef = useRef(null);
  const mobileSegRef = useRef(null);

  const desktopTabOrder = ["overview", "skills", "diagnostics"];
  const desktopTabIdx = Math.max(0, desktopTabOrder.indexOf(activeTab));
  const desktopTabsPill = useSlidingPill(desktopTabsRef, desktopTabIdx);

  const mobileSegOrder = ["profile", "skills", "logs"];
  const mobileSegIdx = Math.max(0, mobileSegOrder.indexOf(mobileSegment));
  const mobileSegPill = useSlidingPill(mobileSegRef, mobileSegIdx);

  return (
    <section id="about" className="about" style={{ position: "relative" }}>
      <FloatingDoodles section="about" />
      <div className="container">
        <div className="section-header anim-rise">
          <h2>About Me</h2>
          <p className="section-subtitle">Dossier &amp; System Diagnostic</p>
        </div>

        {/* ═══════════════════════════════════════════════════════════
            DESKTOP LAYOUT (100% Intact & Untouched for min-width: 901px)
            ═══════════════════════════════════════════════════════════ */}
        <div className="about-layout about-desktop-layout">
          {/* Left Column: Blueprint Picture */}
          <div className="blueprint-column anim-slide-left">
            <div className="blueprint-frame glass">
              <div className="blueprint-grid-lines"></div>
              <img
                src={encodeImagePath(about.profileImage || "/abdi.JPG")}
                alt={about.mobileHeader?.name || "Abdullah Faisal"}
                className="blueprint-image"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.target.style.display = "none";
                  const pNode = e.target.parentElement;
                  if (pNode && !pNode.querySelector(".blueprint-fallback")) {
                    pNode.innerHTML += '<div class="blueprint-fallback">👋<br/>Abdullah</div>';
                  }
                }}
              />
              <div className="blueprint-corner-labels">
                <span className="lbl-tl">{about.cornerLabels?.tl || "CS_STUDENT"}</span>
                <span className="lbl-tr">{about.cornerLabels?.tr || "LGU_PK"}</span>
                <span className="lbl-bl">{about.cornerLabels?.bl || "STATUS: OPEN"}</span>
                <span className="lbl-br">{about.cornerLabels?.br || "v3.14"}</span>
              </div>
            </div>

            <div className="dossier-spec-card glass">
              {(about.specRows || []).map((row, idx) => (
                <div className="spec-row" key={idx}>
                  <span className="spec-label">{row.label}</span>
                  <span className="spec-value">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Interactive Tabbed Panel */}
          <div className="dossier-column anim-slide-right">
            <div
              className="dossier-tabs-menu glass gliding-pill-host"
              ref={desktopTabsRef}
              onMouseLeave={desktopTabsPill.handleContainerLeave}
            >
              <span
                className="gliding-pill-hover about-tab-glide-hover"
                style={desktopTabsPill.hoverPillStyle}
                aria-hidden="true"
              />
              <span
                className="gliding-pill-active about-tab-glide-active"
                style={desktopTabsPill.activePillStyle}
                aria-hidden="true"
              />
              <button
                data-pill-idx={0}
                onMouseEnter={() => desktopTabsPill.handleItemEnter(0)}
                className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
                onClick={() => setActiveTab("overview")}
              >
                <span>[01. Overview]</span>
              </button>
              <button
                data-pill-idx={1}
                onMouseEnter={() => desktopTabsPill.handleItemEnter(1)}
                className={`tab-btn ${activeTab === "skills" ? "active" : ""}`}
                onClick={() => setActiveTab("skills")}
              >
                <span>[02. Skill Node Map]</span>
              </button>
              <button
                data-pill-idx={2}
                onMouseEnter={() => desktopTabsPill.handleItemEnter(2)}
                className={`tab-btn ${activeTab === "diagnostics" ? "active" : ""}`}
                onClick={() => setActiveTab("diagnostics")}
              >
                <span>[03. Diagnostic Logs]</span>
              </button>
            </div>

            <div className="dossier-tab-content glass">
              {activeTab === "overview" && (
                <div className="tab-pane-overview animate-fade-in">
                  <h3 className="tab-title">Journey Specifications</h3>
                  <div className="bio-desktop">
                    {(about.bioParagraphs || []).map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>

                  <div className="dossier-stats">
                    {(about.stats || []).map((stat, idx) => (
                      <div className="dossier-stat-box glass-subtle" key={idx}>
                        <div className="stat-num">{stat.num}</div>
                        <div className="stat-lbl">{stat.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "skills" && (
                <div className="tab-pane-skills animate-fade-in">
                  <h3 className="tab-title">Core Skills Nodes</h3>
                  <p className="tab-instruction">Select a node to query details &rarr;</p>

                  <div className="skills-node-grid">
                    {skills.map((skill, index) => (
                      <button
                        key={index}
                        className={`skill-node-btn ${selectedSkill?.name === skill.name ? "selected" : ""}`}
                        style={{ "--accent-color": "var(--color-primary)" }}
                        onClick={() => setSelectedSkillName(skill.name)}
                      >
                        <span className="node-icon" style={{ color: "var(--color-primary)" }}>
                          {renderIcon(skill.iconName, 15)}
                        </span>
                        <span className="node-name">{skill.name}</span>
                      </button>
                    ))}
                  </div>

                  {selectedSkill && (
                    <div className="skill-detail-panel glass-subtle">
                      <div className="detail-header">
                        <span className="detail-category">
                          {(selectedSkill.category || "CORE").toUpperCase()}
                        </span>
                        <h4 style={{ color: "var(--color-primary)" }}>{selectedSkill.name}</h4>
                      </div>
                      <p className="detail-body">{selectedSkill.detail}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "diagnostics" && (
                <div className="tab-pane-diagnostics animate-fade-in">
                  <h3 className="tab-title">System Diagnostic Log</h3>
                  <div className="terminal-window">
                    <div className="terminal-header-bar">
                      <span className="term-dot term-red"></span>
                      <span className="term-dot term-yellow"></span>
                      <span className="term-dot term-green"></span>
                      <span className="terminal-title">bash - diagnostics</span>
                    </div>
                    <div className="terminal-log-output">
                      {diagnosticLogs.map((log, index) => (
                        <div key={index} className="terminal-log-line">
                          <span className="log-timestamp">[SYS_RUN]</span>{" "}
                          <span className="log-text">{log}</span>
                        </div>
                      ))}
                      <div className="terminal-cursor-line">
                        <span className="terminal-prompt">$</span>
                        <span className="terminal-cursor">▊</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════
            APPLE-STYLE COMPACT MOBILE WIDGET (max-width: 900px)
            ═══════════════════════════════════════════════════════════ */}
        <div className="about-apple-widget">
          {/* iOS Profile Header Card */}
          <div className="apple-profile-header glass">
            <div className="apple-avatar-box">
              <img
                src={encodeImagePath(about.profileImage || "/abdi.JPG")}
                alt={about.mobileHeader?.name || "Abdullah Faisal"}
                className="apple-avatar"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
              <span className="apple-status-pulse"></span>
            </div>
            <div className="apple-header-meta">
              <div className="apple-name-row">
                <h3 className="apple-name">
                  {about.mobileHeader?.name || "Abdullah Faisal"}
                </h3>
                <span className="apple-verified-pill">
                  {about.mobileHeader?.pill || "CS @ LGU"}
                </span>
              </div>
              <p className="apple-role-sub">
                {about.mobileHeader?.roleSub || "IEEE AI/ML Lead • Hackathon Winner"}
              </p>
            </div>
          </div>

          {/* Apple Segmented Control Pill Switcher with Smooth Gliding Pill */}
          <div
            className="apple-segmented-bar glass gliding-pill-host"
            ref={mobileSegRef}
            onMouseLeave={mobileSegPill.handleContainerLeave}
          >
            <span
              className="gliding-pill-active apple-seg-glide-active"
              style={mobileSegPill.activePillStyle}
              aria-hidden="true"
            />
            <button
              data-pill-idx={0}
              type="button"
              className={`apple-segment-btn ${mobileSegment === "profile" ? "active" : ""}`}
              onClick={() => setMobileSegment("profile")}
            >
              <User size={13} />
              <span>Profile</span>
            </button>
            <button
              data-pill-idx={1}
              type="button"
              className={`apple-segment-btn ${mobileSegment === "skills" ? "active" : ""}`}
              onClick={() => setMobileSegment("skills")}
            >
              <Cpu size={13} />
              <span>Skills</span>
            </button>
            <button
              data-pill-idx={2}
              type="button"
              className={`apple-segment-btn ${mobileSegment === "logs" ? "active" : ""}`}
              onClick={() => setMobileSegment("logs")}
            >
              <TerminalSquare size={13} />
              <span>Logs</span>
            </button>
          </div>

          {/* Apple Widget Body (Compact Viewport) */}
          <div className="apple-widget-body glass">
            {mobileSegment === "profile" && (
              <div className="apple-pane animate-fade-in">
                {/* 3 Metric Chips */}
                <div className="apple-metrics-row">
                  {(about.stats || []).map((stat, idx) => (
                    <div className="apple-metric-card glass-subtle" key={idx}>
                      <span className="metric-val">{stat.num}</span>
                      <span className="metric-label">{stat.label}</span>
                    </div>
                  ))}
                </div>

                {/* Clean Bio */}
                <p className="apple-bio-text">{about.mobileBio}</p>

                {/* Quick Info Badges */}
                <div className="apple-quick-tags">
                  {(about.mobileQuickTags || []).map((tag, idx) => (
                    <span
                      key={idx}
                      className={`apple-tag ${tag.highlight ? "active-tag" : ""}`}
                    >
                      {renderIcon(tag.iconName, 11)} {tag.text}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {mobileSegment === "skills" && (
              <div className="apple-pane animate-fade-in">
                <div className="apple-skills-grid">
                  {skills.map((skill, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`apple-skill-chip ${selectedSkill?.name === skill.name ? "selected" : ""}`}
                      onClick={() => setSelectedSkillName(skill.name)}
                    >
                      <span className="chip-icon">{renderIcon(skill.iconName, 14)}</span>
                      <span className="chip-name">{skill.name}</span>
                    </button>
                  ))}
                </div>

                {selectedSkill && (
                  <div className="apple-skill-detail glass-subtle">
                    <span className="detail-tag">{selectedSkill.name}</span>
                    <span className="detail-txt">{selectedSkill.detail}</span>
                  </div>
                )}
              </div>
            )}

            {mobileSegment === "logs" && (
              <div className="apple-pane animate-fade-in">
                <div className="apple-terminal-box">
                  <div className="apple-term-header">
                    <span className="mac-dot red"></span>
                    <span className="mac-dot yellow"></span>
                    <span className="mac-dot green"></span>
                    <span className="mac-title">diagnostics.sh</span>
                  </div>
                  <div className="apple-term-scroll">
                    {diagnosticLogs.map((log, index) => (
                      <div key={index} className="apple-term-row">
                        <span className="apple-term-cyan">[SYS]</span> {log}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
