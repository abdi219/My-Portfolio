/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import initialPortfolioData from "../data/portfolioData.json";

const DRAFT_STORAGE_KEY = "abdi_portfolio_draft_v1";
const GH_CONFIG_STORAGE_KEY = "abdi_portfolio_gh_config_v1";

const PortfolioContext = createContext(null);

function deepMergeWithDefaults(defaults, override) {
  if (!override || typeof override !== "object") return defaults;
  return {
    ...defaults,
    ...override,
    admin: { ...defaults.admin, ...(override.admin || {}) },
    hero: { ...defaults.hero, ...(override.hero || {}) },
    about: {
      ...defaults.about,
      ...(override.about || {}),
      cornerLabels: {
        ...defaults.about.cornerLabels,
        ...(override.about?.cornerLabels || {}),
      },
      mobileHeader: {
        ...defaults.about.mobileHeader,
        ...(override.about?.mobileHeader || {}),
      },
    },
    contact: { ...defaults.contact, ...(override.contact || {}) },
    footer: { ...defaults.footer, ...(override.footer || {}) },
    projects: Array.isArray(override.projects) ? override.projects : defaults.projects,
    achievements: Array.isArray(override.achievements)
      ? override.achievements
      : defaults.achievements,
    certificates: Array.isArray(override.certificates)
      ? override.certificates
      : defaults.certificates,
    extracurricular: Array.isArray(override.extracurricular)
      ? override.extracurricular
      : defaults.extracurricular,
  };
}

function encodeBase64Unicode(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function PortfolioProvider({ children }) {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return deepMergeWithDefaults(initialPortfolioData, parsed);
      }
    } catch {
      // Ignore corrupt local draft
    }
    return initialPortfolioData;
  });

  const [hasLocalDraft, setHasLocalDraft] = useState(() => {
    try {
      return Boolean(localStorage.getItem(DRAFT_STORAGE_KEY));
    } catch {
      return false;
    }
  });

  const [isLocalDevServer, setIsLocalDevServer] = useState(false);

  // Detect if local Vite dev-server CMS save API is available
  useEffect(() => {
    let active = true;
    fetch("/api/cms/ping")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.ok) {
          setIsLocalDevServer(true);
        }
      })
      .catch(() => {
        // Static production mode
      });
    return () => {
      active = false;
    };
  }, []);

  const updateData = useCallback((updater) => {
    setData((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
        setHasLocalDraft(true);
      } catch {
        // Storage quota exceeded (e.g. very large inline base64 image)
      }
      return next;
    });
  }, []);

  const clearLocalDraft = useCallback(() => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setHasLocalDraft(false);
    setData(initialPortfolioData);
  }, []);

  const saveToLocalProject = useCallback(async (payloadOverride) => {
    const payload = payloadOverride || data;
    const res = await fetch("/api/cms/save-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (!res.ok || !result.ok) {
      throw new Error(result.error || "Failed to save to local project.");
    }
    // Clear localStorage draft because disk file now matches
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setHasLocalDraft(false);
    return result;
  }, [data]);

  const uploadMediaFile = useCallback(
    async (file, folder = "uploads") => {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });

      if (isLocalDevServer) {
        const base64 = String(dataUrl).split(",")[1] || "";
        const res = await fetch("/api/cms/upload-file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            folder,
            fileName: file.name,
            base64,
          }),
        });
        const result = await res.json();
        if (res.ok && result.ok && result.path) {
          return { path: result.path, mode: "local-file" };
        }
      }

      // In static production mode, check if GitHub PAT is saved so we can upload straight to public/
      try {
        const savedGh = JSON.parse(localStorage.getItem(GH_CONFIG_STORAGE_KEY) || "null");
        if (savedGh?.token) {
          const safeName = file.name.replace(/[^a-zA-Z0-9._ -]/g, "_");
          const cleanFolder = folder.replace(/[^a-zA-Z0-9._ /-]/g, "").replace(/^\/+|\/+$/g, "") || "uploads";
          const repoFilePath = `public/${cleanFolder}/${safeName}`;
          const base64 = String(dataUrl).split(",")[1] || "";
          const owner = savedGh.owner || data.admin?.githubOwner || "abdi219";
          const repo = savedGh.repo || data.admin?.githubRepo || "My-Portfolio";
          const branch = savedGh.branch || data.admin?.githubBranch || "main";

          const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURI(repoFilePath)}`;
          let existingSha;
          const checkRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
            headers: {
              Authorization: `Bearer ${savedGh.token}`,
              Accept: "application/vnd.github+json",
            },
          });
          if (checkRes.ok) {
            const existing = await checkRes.json();
            existingSha = existing.sha;
          }

          const putRes = await fetch(apiUrl, {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${savedGh.token}`,
              Accept: "application/vnd.github+json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: `cms: upload ${safeName}`,
              content: base64,
              branch,
              ...(existingSha ? { sha: existingSha } : {}),
            }),
          });

          if (putRes.ok) {
            return { path: `/${cleanFolder}/${safeName}`, mode: "github-file" };
          }
        }
      } catch {
        // Fallback to inline preview data URL
      }

      return { path: String(dataUrl), mode: "inline-preview" };
    },
    [isLocalDevServer, data.admin]
  );

  const publishToGitHub = useCallback(
    async ({ token, owner, repo, branch, commitMessage, payloadOverride }) => {
      if (!token) throw new Error("GitHub Personal Access Token is required.");
      const targetOwner = owner || data.admin?.githubOwner || "abdi219";
      const targetRepo = repo || data.admin?.githubRepo || "My-Portfolio";
      const targetBranch = branch || data.admin?.githubBranch || "main";
      const payload = payloadOverride || data;
      const contentStr = JSON.stringify(payload, null, 2) + "\n";
      const apiUrl = `https://api.github.com/repos/${targetOwner}/${targetRepo}/contents/src/data/portfolioData.json`;

      let existingSha;
      const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(targetBranch)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
        },
      });
      if (getRes.ok) {
        const existing = await getRes.json();
        existingSha = existing.sha;
      }

      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: commitMessage || "cms: update portfolio content via Admin Studio",
          content: encodeBase64Unicode(contentStr),
          branch: targetBranch,
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });

      const result = await putRes.json();
      if (!putRes.ok) {
        throw new Error(result?.message || "GitHub API publish failed.");
      }

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
      setHasLocalDraft(false);
      return result;
    },
    [data]
  );

  const exportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "portfolioData.json";
    a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const importJson = useCallback(
    (rawJson) => {
      const parsed = JSON.parse(rawJson);
      const merged = deepMergeWithDefaults(initialPortfolioData, parsed);
      updateData(merged);
      return merged;
    },
    [updateData]
  );

  return (
    <PortfolioContext.Provider
      value={{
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
        ghConfigKey: GH_CONFIG_STORAGE_KEY,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error("usePortfolio must be used within a PortfolioProvider");
  }
  return ctx;
}
