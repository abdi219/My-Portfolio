import React, { useState, useEffect, useRef } from "react";
import "./AdminStudio.css";
import {
  Lock,
  Unlock,
  Save,
  Eye,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Download,
  RotateCcw,
  Settings,
  User,
  FolderGit2,
  Trophy,
  Award,
  Images,
  Mail,
  Sparkles,
  CloudUpload,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Star,
  ArrowLeft,
} from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";
import { ICON_OPTIONS } from "../utils/iconMap";
import { sha256Hex } from "../utils/crypto";
import useSlidingPill from "../hooks/useSlidingPill";

const SESSION_AUTH_KEY = "abdi_studio_unlocked_v1";
const LOCKOUT_KEY = "abdi_studio_lockout_v1";

const encodePreviewUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return encodeURI(path);
};

function moveArrayItem(arr, index, delta) {
  const next = [...arr];
  const target = index + delta;
  if (target < 0 || target >= next.length) return next;
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return next;
}

const AdminStudio = ({ onExit }) => {
  const {
    data,
    updateData,
    hasLocalDraft,
    clearLocalDraft,
    isLocalDevServer,
    saveToLocalProject,
    uploadMediaFile,
    publishToGitHub,
    exportJson,
    importJson,
    ghConfigKey,
  } = usePortfolio();

  // ── Auth State ─────────────────────────────────────────────────────────────
  const [isUnlocked, setIsUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_AUTH_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(() => {
    try {
      return Number(sessionStorage.getItem(LOCKOUT_KEY) || 0);
    } catch {
      return 0;
    }
  });

  // ── Studio UI State ────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("achievements");
  const tabIds = [
    "hero",
    "about",
    "projects",
    "achievements",
    "certificates",
    "extracurricular",
    "contact",
    "settings",
  ];
  const sidebarRef = useRef(null);
  const activeTabIdx = Math.max(0, tabIds.indexOf(activeTab));
  const sidebarPill = useSlidingPill(sidebarRef, activeTabIdx, isUnlocked ? 1 : 0);
  const [expandedItems, setExpandedItems] = useState({});
  const [toast, setToast] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [uploadingKey, setUploadingKey] = useState(null);

  // ── Settings State ─────────────────────────────────────────────────────────
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [ghConfig, setGhConfig] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ghConfigKey) || "null");
      if (saved) return saved;
    } catch {
      // ignore
    }
    return {
      owner: data.admin?.githubOwner || "abdi219",
      repo: data.admin?.githubRepo || "My-Portfolio",
      branch: data.admin?.githubBranch || "main",
      token: "",
      commitMessage: "cms: update portfolio content via Admin Studio",
    };
  });

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const toggleExpanded = (key) => {
    setExpandedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    setAuthError("");
    const now = Date.now();
    if (lockoutUntil > now) {
      const secs = Math.ceil((lockoutUntil - now) / 1000);
      setAuthError(`Too many attempts. Please wait ${secs}s before trying again.`);
      return;
    }

    const expectedHash =
      import.meta.env.VITE_ADMIN_PASSCODE_HASH || data.admin?.passcodeHash;
    const enteredHash = await sha256Hex(passcodeInput.trim());

    if (enteredHash === expectedHash) {
      setIsUnlocked(true);
      setPasscodeInput("");
      setFailedAttempts(0);
      try {
        sessionStorage.setItem(SESSION_AUTH_KEY, "true");
        sessionStorage.removeItem(LOCKOUT_KEY);
      } catch {
        // ignore
      }
      showToast("success", "Admin Studio unlocked.");
    } else {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= 5) {
        const until = Date.now() + 30_000;
        setLockoutUntil(until);
        setFailedAttempts(0);
        try {
          sessionStorage.setItem(LOCKOUT_KEY, String(until));
        } catch {
          // ignore
        }
        setAuthError("5 wrong attempts. Locked for 30 seconds.");
      } else {
        setAuthError(`Incorrect passcode (${nextFails}/5).`);
      }
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    try {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
    } catch {
      // ignore
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (isLocalDevServer) {
        await saveToLocalProject(data);
        showToast("success", "Saved directly to src/data/portfolioData.json!");
      } else {
        showToast(
          "success",
          "Saved to browser preview! Use 'Publish to GitHub' or 'Export JSON' to make it live for everyone."
        );
      }
    } catch (err) {
      showToast("error", err?.message || "Failed to save.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveGhConfig = (next) => {
    setGhConfig(next);
    try {
      localStorage.setItem(ghConfigKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handlePublishGitHub = async () => {
    if (!ghConfig.token) {
      setActiveTab("settings");
      showToast("error", "Add your GitHub Personal Access Token in Settings first.");
      return;
    }
    setIsPublishing(true);
    try {
      await publishToGitHub({
        token: ghConfig.token,
        owner: ghConfig.owner,
        repo: ghConfig.repo,
        branch: ghConfig.branch,
        commitMessage: ghConfig.commitMessage,
        payloadOverride: data,
      });
      showToast(
        "success",
        `Published to ${ghConfig.owner}/${ghConfig.repo} (${ghConfig.branch})! Your live site will redeploy automatically.`
      );
    } catch (err) {
      showToast("error", err?.message || "GitHub publish failed.");
    } finally {
      setIsPublishing(false);
    }
  };

  const handleChangePasscode = async (e) => {
    e.preventDefault();
    const expectedHash = data.admin?.passcodeHash;
    const currHash = await sha256Hex(currentPass.trim());
    if (currHash !== expectedHash) {
      showToast("error", "Current passcode is incorrect.");
      return;
    }
    if (newPass.trim().length < 4) {
      showToast("error", "New passcode must be at least 4 characters.");
      return;
    }
    if (newPass.trim() !== confirmPass.trim()) {
      showToast("error", "New passcodes do not match.");
      return;
    }
    const nextHash = await sha256Hex(newPass.trim());
    const nextData = {
      ...data,
      admin: {
        ...data.admin,
        passcodeHash: nextHash,
      },
    };
    updateData(nextData);
    setCurrentPass("");
    setNewPass("");
    setConfirmPass("");

    if (isLocalDevServer) {
      try {
        await saveToLocalProject(nextData);
        showToast("success", "Passcode updated and saved to project!");
        return;
      } catch {
        // fall through
      }
    }
    showToast("success", "Passcode updated! Remember to Save / Publish.");
  };

  const handleSingleFileUpload = async (file, folder, key, onUploaded) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const res = await uploadMediaFile(file, folder);
      onUploaded(res.path);
      showToast(
        "success",
        res.mode === "local-file"
          ? `Uploaded to public${res.path}`
          : res.mode === "github-file"
          ? `Uploaded to GitHub: public${res.path}`
          : "Loaded inline preview image (save locally or connect GitHub to store as file)."
      );
    } catch (err) {
      showToast("error", err?.message || "Upload failed.");
    } finally {
      setUploadingKey(null);
    }
  };

  const handleImportJsonFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importJson(String(reader.result));
        showToast("success", "Imported portfolioData.json successfully!");
      } catch (err) {
        showToast("error", "Invalid JSON file: " + (err?.message || ""));
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // ── LOCK SCREEN ────────────────────────────────────────────────────────────
  if (!isUnlocked) {
    return (
      <div className="admin-gate-wrapper">
        <div className="admin-gate-card glass">
          <div className="admin-gate-icon">
            <Lock size={24} />
          </div>
          <div className="admin-gate-header">
            <h1>Abdi Studio</h1>
            <p>
              Protected Portfolio Content Manager. Enter your passcode to edit, add,
              or delete items across any section.
            </p>
          </div>

          <form className="admin-gate-form" onSubmit={handleUnlock}>
            <div className="admin-field">
              <label htmlFor="studio-passcode">ADMIN_PASSCODE &gt;</label>
              <input
                id="studio-passcode"
                type="password"
                className="admin-input"
                placeholder="Enter passcode..."
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                autoFocus
                required
              />
            </div>

            {authError && <div className="admin-gate-error">{authError}</div>}

            <button type="submit" className="admin-btn admin-btn-primary">
              <Unlock size={15} />
              <span>Unlock Studio</span>
            </button>
          </form>

          <div className="admin-gate-footer">
            <button type="button" className="admin-back-link" onClick={onExit}>
              <ArrowLeft size={14} />
              <span>Return to Portfolio</span>
            </button>
            <span>SHA-256 Protected</span>
          </div>
        </div>
      </div>
    );
  }

  // ── NAV TABS ───────────────────────────────────────────────────────────────
  const navTabs = [
    { id: "hero", label: "Hero", icon: <Sparkles size={16} /> },
    { id: "about", label: "About & Skills", icon: <User size={16} /> },
    {
      id: "projects",
      label: "Projects",
      icon: <FolderGit2 size={16} />,
      count: data.projects?.length || 0,
    },
    {
      id: "achievements",
      label: "Achievements",
      icon: <Trophy size={16} />,
      count: data.achievements?.length || 0,
    },
    {
      id: "certificates",
      label: "Certificates",
      icon: <Award size={16} />,
      count: data.certificates?.length || 0,
    },
    {
      id: "extracurricular",
      label: "Extra-Curricular",
      icon: <Images size={16} />,
      count: data.extracurricular?.length || 0,
    },
    { id: "contact", label: "Contact & Footer", icon: <Mail size={16} /> },
    { id: "settings", label: "Settings & Publish", icon: <Settings size={16} /> },
  ];

  // ── RENDER SECTION EDITORS ─────────────────────────────────────────────────
  const renderHeroEditor = () => {
    const hero = data.hero || {};
    const setHero = (patch) =>
      updateData((prev) => ({ ...prev, hero: { ...prev.hero, ...patch } }));

    return (
      <div className="admin-panel glass">
        <div className="admin-panel-header">
          <div>
            <h2>Hero Section</h2>
            <p>Edit your landing headline, intro bio, buttons, and mobile pills.</p>
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Greeting</label>
            <input
              className="admin-input"
              value={hero.greeting || ""}
              onChange={(e) => setHero({ greeting: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Display Name</label>
            <input
              className="admin-input"
              value={hero.name || ""}
              onChange={(e) => setHero({ name: e.target.value })}
            />
          </div>
        </div>

        <div className="admin-field">
          <label>Headline / Role Title</label>
          <input
            className="admin-input"
            value={hero.title || ""}
            onChange={(e) => setHero({ title: e.target.value })}
          />
        </div>

        <div className="admin-field">
          <label>Hero Description</label>
          <textarea
            className="admin-textarea"
            value={hero.description || ""}
            onChange={(e) => setHero({ description: e.target.value })}
          />
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Primary Button Text</label>
            <input
              className="admin-input"
              value={hero.primaryBtnText || ""}
              onChange={(e) => setHero({ primaryBtnText: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Secondary Button Text</label>
            <input
              className="admin-input"
              value={hero.secondaryBtnText || ""}
              onChange={(e) => setHero({ secondaryBtnText: e.target.value })}
            />
          </div>
        </div>

        <div className="admin-field">
          <label>Mobile Domain Pills (comma separated)</label>
          <input
            className="admin-input"
            value={(hero.mobilePills || []).join(", ")}
            onChange={(e) =>
              setHero({
                mobilePills: e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
          />
        </div>
      </div>
    );
  };

  const renderAboutEditor = () => {
    const about = data.about || {};
    const setAbout = (patch) =>
      updateData((prev) => ({ ...prev, about: { ...prev.about, ...patch } }));

    return (
      <div className="admin-panel glass">
        <div className="admin-panel-header">
          <div>
            <h2>About Me &amp; Skills</h2>
            <p>Manage bio, stats, spec card, mobile widget, skills, and diagnostic logs.</p>
          </div>
        </div>

        {/* Profile Image */}
        <div className="admin-field">
          <label>Profile Picture Path</label>
          <div className="admin-media-row">
            {about.profileImage && (
              <img
                src={encodePreviewUrl(about.profileImage)}
                alt="Profile"
                className="admin-preview-img"
              />
            )}
            <input
              className="admin-input"
              value={about.profileImage || ""}
              onChange={(e) => setAbout({ profileImage: e.target.value })}
            />
            <label className="admin-btn">
              <Upload size={14} />
              <span>{uploadingKey === "about-pic" ? "Uploading..." : "Upload Photo"}</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) =>
                  handleSingleFileUpload(e.target.files?.[0], "uploads", "about-pic", (p) =>
                    setAbout({ profileImage: p })
                  )
                }
              />
            </label>
          </div>
        </div>

        {/* Bio Paragraphs */}
        <div className="admin-subsection">
          <div className="admin-subsection-header">
            <h3>Desktop Bio Paragraphs</h3>
            <button
              type="button"
              className="admin-btn admin-btn-sm"
              onClick={() =>
                setAbout({ bioParagraphs: [...(about.bioParagraphs || []), "New paragraph..."] })
              }
            >
              <Plus size={13} /> Add Paragraph
            </button>
          </div>
          {(about.bioParagraphs || []).map((para, idx) => (
            <div className="admin-inline-row" key={idx}>
              <textarea
                className="admin-textarea"
                value={para}
                onChange={(e) => {
                  const next = [...(about.bioParagraphs || [])];
                  next[idx] = e.target.value;
                  setAbout({ bioParagraphs: next });
                }}
              />
              <button
                type="button"
                className="admin-btn admin-btn-danger admin-btn-icon"
                title="Delete paragraph"
                onClick={() =>
                  setAbout({
                    bioParagraphs: (about.bioParagraphs || []).filter((_, i) => i !== idx),
                  })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Spec Card Rows */}
        <div className="admin-subsection">
          <div className="admin-subsection-header">
            <h3>Dossier Spec Card Rows</h3>
            <button
              type="button"
              className="admin-btn admin-btn-sm"
              onClick={() =>
                setAbout({
                  specRows: [...(about.specRows || []), { label: "Label", value: "Value" }],
                })
              }
            >
              <Plus size={13} /> Add Spec Row
            </button>
          </div>
          {(about.specRows || []).map((row, idx) => (
            <div className="admin-inline-row" key={idx}>
              <input
                className="admin-input"
                placeholder="Label"
                value={row.label}
                onChange={(e) => {
                  const next = [...(about.specRows || [])];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setAbout({ specRows: next });
                }}
              />
              <input
                className="admin-input"
                placeholder="Value"
                value={row.value}
                onChange={(e) => {
                  const next = [...(about.specRows || [])];
                  next[idx] = { ...next[idx], value: e.target.value };
                  setAbout({ specRows: next });
                }}
              />
              <button
                type="button"
                className="admin-btn admin-btn-danger admin-btn-icon"
                onClick={() =>
                  setAbout({ specRows: (about.specRows || []).filter((_, i) => i !== idx) })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="admin-subsection">
          <div className="admin-subsection-header">
            <h3>Stat Boxes (CGPA, Projects, Semesters...)</h3>
            <button
              type="button"
              className="admin-btn admin-btn-sm"
              onClick={() =>
                setAbout({ stats: [...(about.stats || []), { num: "0", label: "Metric" }] })
              }
            >
              <Plus size={13} /> Add Stat
            </button>
          </div>
          {(about.stats || []).map((stat, idx) => (
            <div className="admin-inline-row" key={idx}>
              <input
                className="admin-input"
                placeholder="Number"
                value={stat.num}
                onChange={(e) => {
                  const next = [...(about.stats || [])];
                  next[idx] = { ...next[idx], num: e.target.value };
                  setAbout({ stats: next });
                }}
              />
              <input
                className="admin-input"
                placeholder="Label"
                value={stat.label}
                onChange={(e) => {
                  const next = [...(about.stats || [])];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setAbout({ stats: next });
                }}
              />
              <button
                type="button"
                className="admin-btn admin-btn-danger admin-btn-icon"
                onClick={() =>
                  setAbout({ stats: (about.stats || []).filter((_, i) => i !== idx) })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Mobile Widget Settings */}
        <div className="admin-subsection">
          <div className="admin-subsection-header">
            <h3>Mobile Profile Widget</h3>
          </div>
          <div className="admin-grid-3">
            <div className="admin-field">
              <label>Name</label>
              <input
                className="admin-input"
                value={about.mobileHeader?.name || ""}
                onChange={(e) =>
                  setAbout({
                    mobileHeader: { ...about.mobileHeader, name: e.target.value },
                  })
                }
              />
            </div>
            <div className="admin-field">
              <label>Badge Pill</label>
              <input
                className="admin-input"
                value={about.mobileHeader?.pill || ""}
                onChange={(e) =>
                  setAbout({
                    mobileHeader: { ...about.mobileHeader, pill: e.target.value },
                  })
                }
              />
            </div>
            <div className="admin-field">
              <label>Subtitle</label>
              <input
                className="admin-input"
                value={about.mobileHeader?.roleSub || ""}
                onChange={(e) =>
                  setAbout({
                    mobileHeader: { ...about.mobileHeader, roleSub: e.target.value },
                  })
                }
              />
            </div>
          </div>
          <div className="admin-field">
            <label>Mobile Compact Bio</label>
            <textarea
              className="admin-textarea"
              value={about.mobileBio || ""}
              onChange={(e) => setAbout({ mobileBio: e.target.value })}
            />
          </div>

          <div className="admin-subsection-header">
            <h3>Mobile Quick Tags</h3>
            <button
              type="button"
              className="admin-btn admin-btn-sm"
              onClick={() =>
                setAbout({
                  mobileQuickTags: [
                    ...(about.mobileQuickTags || []),
                    { iconName: "Trophy", text: "New Tag", highlight: false },
                  ],
                })
              }
            >
              <Plus size={13} /> Add Tag
            </button>
          </div>
          {(about.mobileQuickTags || []).map((tag, idx) => (
            <div className="admin-inline-row" key={idx}>
              <select
                className="admin-select"
                style={{ maxWidth: 160 }}
                value={tag.iconName || "Trophy"}
                onChange={(e) => {
                  const next = [...(about.mobileQuickTags || [])];
                  next[idx] = { ...next[idx], iconName: e.target.value };
                  setAbout({ mobileQuickTags: next });
                }}
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
              <input
                className="admin-input"
                value={tag.text}
                onChange={(e) => {
                  const next = [...(about.mobileQuickTags || [])];
                  next[idx] = { ...next[idx], text: e.target.value };
                  setAbout({ mobileQuickTags: next });
                }}
              />
              <button
                type="button"
                className="admin-btn admin-btn-danger admin-btn-icon"
                onClick={() =>
                  setAbout({
                    mobileQuickTags: (about.mobileQuickTags || []).filter((_, i) => i !== idx),
                  })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Skills */}
        <div className="admin-subsection">
          <div className="admin-subsection-header">
            <h3>Skills ({(about.skills || []).length})</h3>
            <button
              type="button"
              className="admin-btn admin-btn-primary admin-btn-sm"
              onClick={() =>
                setAbout({
                  skills: [
                    {
                      name: "New Skill",
                      category: "core",
                      iconName: "Code2",
                      detail: "Describe how you use this skill.",
                    },
                    ...(about.skills || []),
                  ],
                })
              }
            >
              <Plus size={13} /> Add Skill
            </button>
          </div>
          <div className="admin-items-list">
            {(about.skills || []).map((skill, idx) => (
              <div className="admin-item-card" key={idx}>
                <div className="admin-item-body">
                  <div className="admin-grid-3">
                    <div className="admin-field">
                      <label>Skill Name</label>
                      <input
                        className="admin-input"
                        value={skill.name}
                        onChange={(e) => {
                          const next = [...(about.skills || [])];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setAbout({ skills: next });
                        }}
                      />
                    </div>
                    <div className="admin-field">
                      <label>Category</label>
                      <select
                        className="admin-select"
                        value={skill.category || "core"}
                        onChange={(e) => {
                          const next = [...(about.skills || [])];
                          next[idx] = { ...next[idx], category: e.target.value };
                          setAbout({ skills: next });
                        }}
                      >
                        <option value="lang">lang</option>
                        <option value="web">web</option>
                        <option value="game">game</option>
                        <option value="core">core</option>
                        <option value="soft">soft</option>
                      </select>
                    </div>
                    <div className="admin-field">
                      <label>Icon</label>
                      <div className="admin-inline-row">
                        <select
                          className="admin-select"
                          value={skill.iconName || "Code2"}
                          onChange={(e) => {
                            const next = [...(about.skills || [])];
                            next[idx] = { ...next[idx], iconName: e.target.value };
                            setAbout({ skills: next });
                          }}
                        >
                          {ICON_OPTIONS.map((ic) => (
                            <option key={ic} value={ic}>
                              {ic}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="admin-btn admin-btn-danger admin-btn-icon"
                          onClick={() =>
                            setAbout({
                              skills: (about.skills || []).filter((_, i) => i !== idx),
                            })
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="admin-field">
                    <label>Detail</label>
                    <input
                      className="admin-input"
                      value={skill.detail}
                      onChange={(e) => {
                        const next = [...(about.skills || [])];
                        next[idx] = { ...next[idx], detail: e.target.value };
                        setAbout({ skills: next });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Diagnostic Logs */}
        <div className="admin-subsection">
          <div className="admin-subsection-header">
            <h3>System Diagnostic Logs</h3>
            <button
              type="button"
              className="admin-btn admin-btn-sm"
              onClick={() =>
                setAbout({
                  diagnosticLogs: [...(about.diagnosticLogs || []), "[STATUS]: New log entry"],
                })
              }
            >
              <Plus size={13} /> Add Log Line
            </button>
          </div>
          {(about.diagnosticLogs || []).map((log, idx) => (
            <div className="admin-inline-row" key={idx}>
              <input
                className="admin-input"
                value={log}
                onChange={(e) => {
                  const next = [...(about.diagnosticLogs || [])];
                  next[idx] = e.target.value;
                  setAbout({ diagnosticLogs: next });
                }}
              />
              <button
                type="button"
                className="admin-btn admin-btn-danger admin-btn-icon"
                onClick={() =>
                  setAbout({
                    diagnosticLogs: (about.diagnosticLogs || []).filter((_, i) => i !== idx),
                  })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderProjectsEditor = () => {
    const projects = data.projects || [];
    const setProjects = (next) => updateData((prev) => ({ ...prev, projects: next }));

    const handleAdd = () => {
      const id = `proj-${Date.now()}`;
      setProjects([
        {
          id,
          title: "New Project",
          description: "Describe what you built, architecture, and key technical highlights.",
          tech: ["React", "AI"],
          github: "https://github.com/abdi219",
          demo: "#",
          color: "#3b82f6",
          romSize: "10 MB",
          genre: "AI / SYSTEM",
        },
        ...projects,
      ]);
      setExpandedItems((prev) => ({ ...prev, [`proj-${id}`]: true }));
    };

    return (
      <div className="admin-panel glass">
        <div className="admin-panel-header">
          <div>
            <h2>Featured Projects</h2>
            <p>Add, edit, reorder, or remove arcade cartridges in your Projects section.</p>
          </div>
          <button type="button" className="admin-btn admin-btn-primary" onClick={handleAdd}>
            <Plus size={15} /> Add Project
          </button>
        </div>

        <div className="admin-items-list">
          {projects.map((proj, idx) => {
            const key = `proj-${proj.id || idx}`;
            const isOpen = !!expandedItems[key];
            return (
              <div className="admin-item-card" key={proj.id || idx}>
                <div className="admin-item-card-header" onClick={() => toggleExpanded(key)}>
                  <div className="admin-item-summary">
                    <span className="admin-item-index">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="admin-item-title-wrap">
                      <div className="admin-item-title">{proj.title || "Untitled Project"}</div>
                      <div className="admin-item-sub">
                        {proj.genre} • {proj.romSize}
                      </div>
                    </div>
                  </div>
                  <div className="admin-item-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      disabled={idx === 0}
                      onClick={() => setProjects(moveArrayItem(projects, idx, -1))}
                      title="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      disabled={idx === projects.length - 1}
                      onClick={() => setProjects(moveArrayItem(projects, idx, 1))}
                      title="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-icon"
                      onClick={() => setProjects(projects.filter((_, i) => i !== idx))}
                      title="Delete project"
                    >
                      <Trash2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      onClick={() => toggleExpanded(key)}
                    >
                      {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="admin-item-body">
                    <div className="admin-grid-3">
                      <div className="admin-field">
                        <label>Project Title</label>
                        <input
                          className="admin-input"
                          value={proj.title || ""}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, title: e.target.value };
                            setProjects(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Genre Tag</label>
                        <input
                          className="admin-input"
                          value={proj.genre || ""}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, genre: e.target.value };
                            setProjects(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>ROM Size</label>
                        <input
                          className="admin-input"
                          value={proj.romSize || ""}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, romSize: e.target.value };
                            setProjects(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="admin-field">
                      <label>Description</label>
                      <textarea
                        className="admin-textarea"
                        value={proj.description || ""}
                        onChange={(e) => {
                          const next = [...projects];
                          next[idx] = { ...proj, description: e.target.value };
                          setProjects(next);
                        }}
                      />
                    </div>

                    <div className="admin-grid-3">
                      <div className="admin-field">
                        <label>GitHub URL</label>
                        <input
                          className="admin-input"
                          value={proj.github || ""}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, github: e.target.value };
                            setProjects(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Demo URL (or # if offline)</label>
                        <input
                          className="admin-input"
                          value={proj.demo || "#"}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, demo: e.target.value };
                            setProjects(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Accent Color</label>
                        <input
                          type="color"
                          className="admin-input"
                          style={{ height: 40, padding: 4 }}
                          value={proj.color || "#3b82f6"}
                          onChange={(e) => {
                            const next = [...projects];
                            next[idx] = { ...proj, color: e.target.value };
                            setProjects(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="admin-field">
                      <label>Tech Stack Tags (comma separated)</label>
                      <input
                        className="admin-input"
                        value={(proj.tech || []).join(", ")}
                        onChange={(e) => {
                          const next = [...projects];
                          next[idx] = {
                            ...proj,
                            tech: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          };
                          setProjects(next);
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderAchievementsEditor = () => {
    const items = data.achievements || [];
    const setItems = (next) => updateData((prev) => ({ ...prev, achievements: next }));

    const handleAdd = () => {
      const id = `ach-${Date.now()}`;
      setItems([
        {
          id,
          bubbleLabel: "New Win",
          iconName: "Trophy",
          title: "New Achievement or Hackathon",
          issuer: "Organization Name",
          categoryLabel: "HACKATHON",
          date: "2026",
          badge: "VERIFIED MILESTONE",
          highlight: "Key one-line technical highlight",
          description: "Describe the challenge, your technical approach, and the outcome.",
          image: "/image.png",
          verification: "Verified • Official Award",
          tags: ["Hackathon", "ComputerScience"],
        },
        ...items,
      ]);
      setExpandedItems((prev) => ({ ...prev, [`ach-${id}`]: true }));
    };

    return (
      <div className="admin-panel glass">
        <div className="admin-panel-header">
          <div>
            <h2>Achievements &amp; Hackathons</h2>
            <p>Add, edit, upload photos, reorder, or delete items in your Achievements strip.</p>
          </div>
          <button type="button" className="admin-btn admin-btn-primary" onClick={handleAdd}>
            <Plus size={15} /> Add Achievement
          </button>
        </div>

        <div className="admin-items-list">
          {items.map((item, idx) => {
            const key = `ach-${item.id || idx}`;
            const isOpen = !!expandedItems[key];
            return (
              <div className="admin-item-card" key={item.id || idx}>
                <div className="admin-item-card-header" onClick={() => toggleExpanded(key)}>
                  <div className="admin-item-summary">
                    <span className="admin-item-index">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {item.image && (
                      <img
                        src={encodePreviewUrl(item.image)}
                        alt=""
                        className="admin-item-thumb"
                      />
                    )}
                    <div className="admin-item-title-wrap">
                      <div className="admin-item-title">{item.title || "Untitled"}</div>
                      <div className="admin-item-sub">
                        {item.issuer} • {item.date} • {item.categoryLabel}
                      </div>
                    </div>
                  </div>
                  <div className="admin-item-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      disabled={idx === 0}
                      onClick={() => setItems(moveArrayItem(items, idx, -1))}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      disabled={idx === items.length - 1}
                      onClick={() => setItems(moveArrayItem(items, idx, 1))}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-icon"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      onClick={() => toggleExpanded(key)}
                    >
                      {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="admin-item-body">
                    <div className="admin-grid-2">
                      <div className="admin-field">
                        <label>Title</label>
                        <input
                          className="admin-input"
                          value={item.title || ""}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, title: e.target.value };
                            setItems(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Issuer / Organizer</label>
                        <input
                          className="admin-input"
                          value={item.issuer || ""}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, issuer: e.target.value };
                            setItems(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="admin-grid-3">
                      <div className="admin-field">
                        <label>Bubble Label (short)</label>
                        <input
                          className="admin-input"
                          value={item.bubbleLabel || ""}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, bubbleLabel: e.target.value };
                            setItems(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Category Badge</label>
                        <input
                          className="admin-input"
                          value={item.categoryLabel || ""}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, categoryLabel: e.target.value };
                            setItems(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Date</label>
                        <input
                          className="admin-input"
                          value={item.date || ""}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, date: e.target.value };
                            setItems(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="admin-grid-2">
                      <div className="admin-field">
                        <label>Icon</label>
                        <select
                          className="admin-select"
                          value={item.iconName || "Trophy"}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, iconName: e.target.value };
                            setItems(next);
                          }}
                        >
                          {ICON_OPTIONS.map((ic) => (
                            <option key={ic} value={ic}>
                              {ic}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="admin-field">
                        <label>Verification Text</label>
                        <input
                          className="admin-input"
                          value={item.verification || ""}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, verification: e.target.value };
                            setItems(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="admin-field">
                      <label>Highlight Strip</label>
                      <input
                        className="admin-input"
                        value={item.highlight || ""}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, highlight: e.target.value };
                          setItems(next);
                        }}
                      />
                    </div>

                    <div className="admin-field">
                      <label>Description</label>
                      <textarea
                        className="admin-textarea"
                        value={item.description || ""}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, description: e.target.value };
                          setItems(next);
                        }}
                      />
                    </div>

                    <div className="admin-field">
                      <label>Hashtags (comma separated, without #)</label>
                      <input
                        className="admin-input"
                        value={(item.tags || []).join(", ")}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = {
                            ...item,
                            tags: e.target.value
                              .split(",")
                              .map((s) => s.trim().replace(/^#/, ""))
                              .filter(Boolean),
                          };
                          setItems(next);
                        }}
                      />
                    </div>

                    <div className="admin-field">
                      <label>Image Path / Upload</label>
                      <div className="admin-media-row">
                        {item.image && (
                          <img
                            src={encodePreviewUrl(item.image)}
                            alt={item.title}
                            className="admin-preview-img"
                          />
                        )}
                        <input
                          className="admin-input"
                          value={item.image || ""}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx] = { ...item, image: e.target.value };
                            setItems(next);
                          }}
                        />
                        <label className="admin-btn">
                          <Upload size={14} />
                          <span>
                            {uploadingKey === key ? "Uploading..." : "Upload Image"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) =>
                              handleSingleFileUpload(
                                e.target.files?.[0],
                                "Achievements & Hackathons",
                                key,
                                (p) => {
                                  const next = [...items];
                                  next[idx] = { ...item, image: p };
                                  setItems(next);
                                }
                              )
                            }
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderCertificatesEditor = () => {
    const certs = data.certificates || [];
    const setCerts = (next) => updateData((prev) => ({ ...prev, certificates: next }));

    const handleAdd = () => {
      const id = `cert-${Date.now()}`;
      setCerts([
        {
          id,
          title: "New Certificate",
          issuer: "Issuer Name",
          date: "2026",
          iconName: "Award",
          idTag: `CERT-${Date.now().toString().slice(-4)}`,
          hash: `0x${Date.now().toString(16)}`,
          credentialUrl: "",
          image: "",
        },
        ...certs,
      ]);
      setExpandedItems((prev) => ({ ...prev, [`cert-${id}`]: true }));
    };

    return (
      <div className="admin-panel glass">
        <div className="admin-panel-header">
          <div>
            <h2>Certificates</h2>
            <p>Manage keycard archive slots and holographic projector certificates.</p>
          </div>
          <button type="button" className="admin-btn admin-btn-primary" onClick={handleAdd}>
            <Plus size={15} /> Add Certificate
          </button>
        </div>

        <div className="admin-items-list">
          {certs.map((cert, idx) => {
            const key = `cert-${cert.id || idx}`;
            const isOpen = !!expandedItems[key];
            return (
              <div className="admin-item-card" key={cert.id || idx}>
                <div className="admin-item-card-header" onClick={() => toggleExpanded(key)}>
                  <div className="admin-item-summary">
                    <span className="admin-item-index">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {cert.image && (
                      <img
                        src={encodePreviewUrl(cert.image)}
                        alt=""
                        className="admin-item-thumb"
                      />
                    )}
                    <div className="admin-item-title-wrap">
                      <div className="admin-item-title">{cert.title || "Untitled"}</div>
                      <div className="admin-item-sub">
                        {cert.issuer} • {cert.date}
                      </div>
                    </div>
                  </div>
                  <div className="admin-item-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      disabled={idx === 0}
                      onClick={() => setCerts(moveArrayItem(certs, idx, -1))}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      disabled={idx === certs.length - 1}
                      onClick={() => setCerts(moveArrayItem(certs, idx, 1))}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-icon"
                      onClick={() => setCerts(certs.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      onClick={() => toggleExpanded(key)}
                    >
                      {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="admin-item-body">
                    <div className="admin-grid-3">
                      <div className="admin-field">
                        <label>Title</label>
                        <input
                          className="admin-input"
                          value={cert.title || ""}
                          onChange={(e) => {
                            const next = [...certs];
                            next[idx] = { ...cert, title: e.target.value };
                            setCerts(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Issuer</label>
                        <input
                          className="admin-input"
                          value={cert.issuer || ""}
                          onChange={(e) => {
                            const next = [...certs];
                            next[idx] = { ...cert, issuer: e.target.value };
                            setCerts(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Date / Year</label>
                        <input
                          className="admin-input"
                          value={cert.date || ""}
                          onChange={(e) => {
                            const next = [...certs];
                            next[idx] = { ...cert, date: e.target.value };
                            setCerts(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="admin-grid-3">
                      <div className="admin-field">
                        <label>Icon</label>
                        <select
                          className="admin-select"
                          value={cert.iconName || "Award"}
                          onChange={(e) => {
                            const next = [...certs];
                            next[idx] = { ...cert, iconName: e.target.value };
                            setCerts(next);
                          }}
                        >
                          {ICON_OPTIONS.map((ic) => (
                            <option key={ic} value={ic}>
                              {ic}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="admin-field">
                        <label>Hash</label>
                        <input
                          className="admin-input"
                          value={cert.hash || ""}
                          onChange={(e) => {
                            const next = [...certs];
                            next[idx] = { ...cert, hash: e.target.value };
                            setCerts(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>ID Tag</label>
                        <input
                          className="admin-input"
                          value={cert.idTag || ""}
                          onChange={(e) => {
                            const next = [...certs];
                            next[idx] = { ...cert, idTag: e.target.value };
                            setCerts(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="admin-field">
                      <label>Verification URL (optional)</label>
                      <input
                        className="admin-input"
                        placeholder="https://..."
                        value={cert.credentialUrl || ""}
                        onChange={(e) => {
                          const next = [...certs];
                          next[idx] = { ...cert, credentialUrl: e.target.value };
                          setCerts(next);
                        }}
                      />
                    </div>

                    <div className="admin-field">
                      <label>Certificate Image / Upload</label>
                      <div className="admin-media-row">
                        {cert.image && (
                          <img
                            src={encodePreviewUrl(cert.image)}
                            alt={cert.title}
                            className="admin-preview-img"
                          />
                        )}
                        <input
                          className="admin-input"
                          value={cert.image || ""}
                          onChange={(e) => {
                            const next = [...certs];
                            next[idx] = { ...cert, image: e.target.value };
                            setCerts(next);
                          }}
                        />
                        <label className="admin-btn">
                          <Upload size={14} />
                          <span>
                            {uploadingKey === key ? "Uploading..." : "Upload Image"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) =>
                              handleSingleFileUpload(e.target.files?.[0], "Certs", key, (p) => {
                                const next = [...certs];
                                next[idx] = { ...cert, image: p };
                                setCerts(next);
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderExtraCurricularEditor = () => {
    const events = data.extracurricular || [];
    const setEvents = (next) => updateData((prev) => ({ ...prev, extracurricular: next }));

    const handleAdd = () => {
      const id = `evt-${Date.now()}`;
      setEvents([
        {
          id,
          title: "New Event or Hackathon",
          subtitle: "Short description of the event",
          category: "hackathon",
          date: "Dec 2026",
          coverImage: "",
          images: [],
        },
        ...events,
      ]);
      setExpandedItems((prev) => ({ ...prev, [`evt-${id}`]: true }));
    };

    const handleMultiUpload = async (files, idx, eventObj) => {
      if (!files?.length) return;
      const folder = eventObj.title?.trim() || "uploads";
      const key = `evt-multi-${idx}`;
      setUploadingKey(key);
      try {
        const uploadedPaths = [];
        for (const file of Array.from(files)) {
          const res = await uploadMediaFile(file, folder);
          uploadedPaths.push(res.path);
        }
        const next = [...events];
        const nextImages = [...(eventObj.images || []), ...uploadedPaths];
        next[idx] = {
          ...eventObj,
          images: nextImages,
          coverImage: eventObj.coverImage || nextImages[0] || "",
        };
        setEvents(next);
        showToast("success", `Added ${uploadedPaths.length} photo(s) to ${eventObj.title}!`);
      } catch (err) {
        showToast("error", err?.message || "Upload failed.");
      } finally {
        setUploadingKey(null);
      }
    };

    return (
      <div className="admin-panel glass">
        <div className="admin-panel-header">
          <div>
            <h2>Extra-Curricular Events</h2>
            <p>Manage 3D coverflow cards and multi-photo event galleries.</p>
          </div>
          <button type="button" className="admin-btn admin-btn-primary" onClick={handleAdd}>
            <Plus size={15} /> Add Event
          </button>
        </div>

        <div className="admin-items-list">
          {events.map((ev, idx) => {
            const key = `evt-${ev.id || idx}`;
            const isOpen = !!expandedItems[key];
            return (
              <div className="admin-item-card" key={ev.id || idx}>
                <div className="admin-item-card-header" onClick={() => toggleExpanded(key)}>
                  <div className="admin-item-summary">
                    <span className="admin-item-index">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {ev.coverImage && (
                      <img
                        src={encodePreviewUrl(ev.coverImage)}
                        alt=""
                        className="admin-item-thumb"
                      />
                    )}
                    <div className="admin-item-title-wrap">
                      <div className="admin-item-title">{ev.title || "Untitled Event"}</div>
                      <div className="admin-item-sub">
                        {ev.date} • {(ev.images || []).length} photo(s) • {ev.category}
                      </div>
                    </div>
                  </div>
                  <div className="admin-item-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      disabled={idx === 0}
                      onClick={() => setEvents(moveArrayItem(events, idx, -1))}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      disabled={idx === events.length - 1}
                      onClick={() => setEvents(moveArrayItem(events, idx, 1))}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger admin-btn-icon"
                      onClick={() => setEvents(events.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-icon"
                      onClick={() => toggleExpanded(key)}
                    >
                      {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="admin-item-body">
                    <div className="admin-grid-2">
                      <div className="admin-field">
                        <label>Event Title</label>
                        <input
                          className="admin-input"
                          value={ev.title || ""}
                          onChange={(e) => {
                            const next = [...events];
                            next[idx] = { ...ev, title: e.target.value };
                            setEvents(next);
                          }}
                        />
                      </div>
                      <div className="admin-field">
                        <label>Subtitle</label>
                        <input
                          className="admin-input"
                          value={ev.subtitle || ""}
                          onChange={(e) => {
                            const next = [...events];
                            next[idx] = { ...ev, subtitle: e.target.value };
                            setEvents(next);
                          }}
                        />
                      </div>
                    </div>

                    <div className="admin-grid-2">
                      <div className="admin-field">
                        <label>Category</label>
                        <select
                          className="admin-select"
                          value={ev.category || "hackathon"}
                          onChange={(e) => {
                            const next = [...events];
                            next[idx] = { ...ev, category: e.target.value };
                            setEvents(next);
                          }}
                        >
                          <option value="hackathon">Hackathon</option>
                          <option value="tour">Industrial Tour</option>
                          <option value="workshop">AI Workshop</option>
                          <option value="mentorship">Mentorship</option>
                          <option value="open_source">Open Source</option>
                        </select>
                      </div>
                      <div className="admin-field">
                        <label>Date</label>
                        <input
                          className="admin-input"
                          value={ev.date || ""}
                          onChange={(e) => {
                            const next = [...events];
                            next[idx] = { ...ev, date: e.target.value };
                            setEvents(next);
                          }}
                        />
                      </div>
                    </div>

                    {/* Multi-photo gallery manager */}
                    <div className="admin-subsection">
                      <div className="admin-subsection-header">
                        <h3>Event Photos ({(ev.images || []).length})</h3>
                        <label className="admin-btn admin-btn-sm admin-btn-primary">
                          <Upload size={13} />
                          <span>
                            {uploadingKey === `evt-multi-${idx}`
                              ? "Uploading..."
                              : "Upload Photos (Multi)"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            hidden
                            onChange={(e) => handleMultiUpload(e.target.files, idx, ev)}
                          />
                        </label>
                      </div>

                      <div className="admin-inline-row">
                        <input
                          className="admin-input"
                          placeholder="Or paste an image path (e.g. /Folder/Pic1.jpeg) and press Enter"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const val = e.currentTarget.value.trim();
                              if (!val) return;
                              const next = [...events];
                              const nextImgs = [...(ev.images || []), val];
                              next[idx] = {
                                ...ev,
                                images: nextImgs,
                                coverImage: ev.coverImage || val,
                              };
                              setEvents(next);
                              e.currentTarget.value = "";
                            }
                          }}
                        />
                      </div>

                      <div className="admin-gallery-grid">
                        {(ev.images || []).map((imgUrl, imgIdx) => {
                          const isCover = ev.coverImage === imgUrl;
                          return (
                            <div
                              key={imgIdx}
                              className={`admin-gallery-tile ${isCover ? "is-cover" : ""}`}
                            >
                              <img src={encodePreviewUrl(imgUrl)} alt="" />
                              <div className="admin-gallery-tile-actions">
                                <button
                                  type="button"
                                  className={`admin-btn admin-btn-sm ${
                                    isCover ? "admin-btn-primary" : ""
                                  }`}
                                  title="Set as cover photo"
                                  onClick={() => {
                                    const next = [...events];
                                    next[idx] = { ...ev, coverImage: imgUrl };
                                    setEvents(next);
                                  }}
                                >
                                  <Star size={11} /> {isCover ? "Cover" : "Set"}
                                </button>
                                <button
                                  type="button"
                                  className="admin-btn admin-btn-danger admin-btn-icon"
                                  title="Remove photo"
                                  onClick={() => {
                                    const nextImgs = (ev.images || []).filter(
                                      (_, i) => i !== imgIdx
                                    );
                                    const next = [...events];
                                    next[idx] = {
                                      ...ev,
                                      images: nextImgs,
                                      coverImage:
                                        ev.coverImage === imgUrl
                                          ? nextImgs[0] || ""
                                          : ev.coverImage,
                                    };
                                    setEvents(next);
                                  }}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderContactFooterEditor = () => {
    const contact = data.contact || {};
    const footer = data.footer || {};
    const setContact = (patch) =>
      updateData((prev) => ({ ...prev, contact: { ...prev.contact, ...patch } }));
    const setFooter = (patch) =>
      updateData((prev) => ({ ...prev, footer: { ...prev.footer, ...patch } }));

    return (
      <div className="admin-panel glass">
        <div className="admin-panel-header">
          <div>
            <h2>Contact &amp; Footer</h2>
            <p>Update email, social links, resume PDF, terminal logs, and copyright name.</p>
          </div>
        </div>

        <div className="admin-field">
          <label>Contact Subtitle</label>
          <input
            className="admin-input"
            value={contact.subtitle || ""}
            onChange={(e) => setContact({ subtitle: e.target.value })}
          />
        </div>

        <div className="admin-grid-3">
          <div className="admin-field">
            <label>Email</label>
            <input
              className="admin-input"
              value={contact.email || ""}
              onChange={(e) => {
                setContact({ email: e.target.value });
                setFooter({ email: e.target.value });
              }}
            />
          </div>
          <div className="admin-field">
            <label>GitHub URL</label>
            <input
              className="admin-input"
              value={contact.github || ""}
              onChange={(e) => {
                setContact({ github: e.target.value });
                setFooter({ github: e.target.value });
              }}
            />
          </div>
          <div className="admin-field">
            <label>LinkedIn URL</label>
            <input
              className="admin-input"
              value={contact.linkedin || ""}
              onChange={(e) => {
                setContact({ linkedin: e.target.value });
                setFooter({ linkedin: e.target.value });
              }}
            />
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label>Resume PDF Path</label>
            <div className="admin-media-row">
              <input
                className="admin-input"
                value={contact.resumePath || ""}
                onChange={(e) => setContact({ resumePath: e.target.value })}
              />
              <label className="admin-btn">
                <Upload size={14} />
                <span>{uploadingKey === "resume" ? "Uploading..." : "Upload PDF"}</span>
                <input
                  type="file"
                  accept=".pdf"
                  hidden
                  onChange={(e) =>
                    handleSingleFileUpload(e.target.files?.[0], "uploads", "resume", (p) =>
                      setContact({ resumePath: p })
                    )
                  }
                />
              </label>
            </div>
          </div>
          <div className="admin-field">
            <label>Footer Copyright Name</label>
            <input
              className="admin-input"
              value={footer.copyrightName || ""}
              onChange={(e) => setFooter({ copyrightName: e.target.value })}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderSettingsEditor = () => (
    <div className="admin-panel glass">
      <div className="admin-panel-header">
        <div>
          <h2>Settings, Security &amp; Live Publishing</h2>
          <p>Change your Admin passcode, configure 1-click GitHub publishing, or export JSON.</p>
        </div>
      </div>

      {/* Change Passcode */}
      <form className="admin-subsection" style={{ borderTop: "none", paddingTop: 0 }} onSubmit={handleChangePasscode}>
        <h3>Change Admin Passcode</h3>
        <div className="admin-grid-3">
          <div className="admin-field">
            <label>Current Passcode</label>
            <input
              type="password"
              className="admin-input"
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
              required
            />
          </div>
          <div className="admin-field">
            <label>New Passcode</label>
            <input
              type="password"
              className="admin-input"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              required
            />
          </div>
          <div className="admin-field">
            <label>Confirm New Passcode</label>
            <input
              type="password"
              className="admin-input"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <button type="submit" className="admin-btn admin-btn-primary">
            <Lock size={14} /> Update Passcode
          </button>
        </div>
      </form>

      {/* Direct GitHub Publish */}
      <div className="admin-subsection">
        <h3>1-Click Publish to GitHub (Optional — For Live Deployed Site)</h3>
        <p className="admin-help-text">
          Your token is stored ONLY in this browser&apos;s localStorage and never committed to code.
          With a fine-grained token (Contents: Read &amp; Write on this repo), clicking{" "}
          <strong>Publish to GitHub</strong> updates <code>src/data/portfolioData.json</code>{" "}
          directly so your live portfolio automatically rebuilds!
        </p>
        <div className="admin-grid-3">
          <div className="admin-field">
            <label>GitHub Owner</label>
            <input
              className="admin-input"
              value={ghConfig.owner}
              onChange={(e) => handleSaveGhConfig({ ...ghConfig, owner: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Repository</label>
            <input
              className="admin-input"
              value={ghConfig.repo}
              onChange={(e) => handleSaveGhConfig({ ...ghConfig, repo: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Branch</label>
            <input
              className="admin-input"
              value={ghConfig.branch}
              onChange={(e) => handleSaveGhConfig({ ...ghConfig, branch: e.target.value })}
            />
          </div>
        </div>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>GitHub Personal Access Token (PAT)</label>
            <input
              type="password"
              className="admin-input"
              placeholder="github_pat_..."
              value={ghConfig.token}
              onChange={(e) => handleSaveGhConfig({ ...ghConfig, token: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label>Commit Message</label>
            <input
              className="admin-input"
              value={ghConfig.commitMessage}
              onChange={(e) =>
                handleSaveGhConfig({ ...ghConfig, commitMessage: e.target.value })
              }
            />
          </div>
        </div>
        <div>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={isPublishing}
            onClick={handlePublishGitHub}
          >
            <CloudUpload size={15} />
            <span>{isPublishing ? "Publishing..." : "Publish Now to GitHub"}</span>
          </button>
        </div>
      </div>

      {/* Backup / Export / Reset */}
      <div className="admin-subsection">
        <h3>JSON Backup &amp; Restore</h3>
        <div className="admin-media-row">
          <button type="button" className="admin-btn" onClick={exportJson}>
            <Download size={14} /> Download portfolioData.json
          </button>
          <label className="admin-btn">
            <Upload size={14} /> Import portfolioData.json
            <input type="file" accept=".json,application/json" hidden onChange={handleImportJsonFile} />
          </label>
          <button
            type="button"
            className="admin-btn admin-btn-danger"
            onClick={() => {
              clearLocalDraft();
              showToast("success", "Reset to repository data.");
            }}
          >
            <RotateCcw size={14} /> Reset Unsaved Draft
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="admin-shell">
      {/* Top Bar */}
      <header className="admin-topbar">
        <div className="admin-brand">
          <span className="admin-brand-title">ABDI_STUDIO // CMS</span>
          <span className={`admin-mode-pill ${isLocalDevServer ? "local" : "static"}`}>
            {isLocalDevServer ? "● LOCAL DEV (DIRECT DISK SAVE)" : "● LIVE MODE (PREVIEW / GITHUB)"}
          </span>
        </div>

        <div className="admin-topbar-actions">
          <button type="button" className="admin-btn" onClick={onExit}>
            <Eye size={14} /> Preview Portfolio
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={isSaving}
            onClick={handleSave}
          >
            <Save size={14} />
            <span>{isSaving ? "Saving..." : isLocalDevServer ? "Save to Project" : "Save Preview"}</span>
          </button>
          {ghConfig.token && (
            <button
              type="button"
              className="admin-btn"
              disabled={isPublishing}
              onClick={handlePublishGitHub}
            >
              <CloudUpload size={14} />
              <span>{isPublishing ? "Publishing..." : "Publish Live"}</span>
            </button>
          )}
          <button type="button" className="admin-btn admin-btn-danger" onClick={handleLock}>
            <Lock size={14} /> Lock
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="admin-body">
        <aside
          className="admin-sidebar gliding-pill-host"
          ref={sidebarRef}
          onMouseLeave={sidebarPill.handleContainerLeave}
        >
          <span
            className="gliding-pill-hover admin-nav-glide-hover"
            style={sidebarPill.hoverPillStyle}
            aria-hidden="true"
          />
          <span
            className="gliding-pill-active admin-nav-glide-active"
            style={sidebarPill.activePillStyle}
            aria-hidden="true"
          />
          {navTabs.map((tab, idx) => (
            <button
              key={tab.id}
              data-pill-idx={idx}
              onMouseEnter={() => sidebarPill.handleItemEnter(idx)}
              type="button"
              className={`admin-nav-btn ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="admin-nav-btn-left">
                {tab.icon}
                <span>{tab.label}</span>
              </span>
              {typeof tab.count === "number" && (
                <span className="admin-count-badge">{tab.count}</span>
              )}
            </button>
          ))}
        </aside>

        <main className="admin-main">
          {hasLocalDraft && (
            <div className="admin-draft-banner">
              <span>
                You have unsaved draft changes active in preview.{" "}
                {isLocalDevServer
                  ? "Click 'Save to Project' to write them to src/data/portfolioData.json."
                  : "Use 'Publish Live' or 'Download portfolioData.json' to persist them."}
              </span>
              <button
                type="button"
                className="admin-btn admin-btn-sm"
                onClick={() => {
                  clearLocalDraft();
                  showToast("success", "Draft discarded and synced from repo.");
                }}
              >
                <RotateCcw size={12} /> Discard Draft
              </button>
            </div>
          )}

          {activeTab === "hero" && renderHeroEditor()}
          {activeTab === "about" && renderAboutEditor()}
          {activeTab === "projects" && renderProjectsEditor()}
          {activeTab === "achievements" && renderAchievementsEditor()}
          {activeTab === "certificates" && renderCertificatesEditor()}
          {activeTab === "extracurricular" && renderExtraCurricularEditor()}
          {activeTab === "contact" && renderContactFooterEditor()}
          {activeTab === "settings" && renderSettingsEditor()}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`admin-toast ${toast.type}`}>
          {toast.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};

export default AdminStudio;
