import React, { useEffect, useMemo, useState } from "react";
import {
  Menu,
  X,
  ZoomIn,
  ZoomOut,
  Printer,
  ChevronLeft,
  ChevronRight as NextIcon,
  Image as ImageIcon,
  CheckCircle2,
} from "lucide-react";
import modules from "./data/ossservices.json";
import Sidebar from "./components/Sidebar";

const isBackofficeStep = (item) => {
  const text =
    `${item.step || ""} ${(item.callouts || []).map((c) => c.action).join(" ")}`.toLowerCase();
  return /backoffice|back office|officer|cases queue|signature queue|claim task|verify & forward|approve application|signed & sealed|e-signature|signing pin|complete task|decision reason/.test(
    text,
  );
};

const pages = modules.flatMap((module, moduleIndex) =>
  module.submodules.map((submodule, submoduleIndex) => ({
    module: { ...module, id: module.id || `module-${moduleIndex}` },
    submodule,
    moduleIndex,
    submoduleIndex,
    pageId: `${module.id}-page-${submoduleIndex + 1}`,
    pageNumberInModule: submoduleIndex + 1,
    totalPagesInModule: module.submodules.length,
  })),
);

export default function App() {
  const [category, setCategory] = useState("frontservices");
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(
    new Set(["module-0", "mod-municipality"]),
  );
  const [zoom, setZoom] = useState(100);
  const [notes, setNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("oss-manual-notes") || "{}");
    } catch {
      return {};
    }
  });
  const [noteDraft, setNoteDraft] = useState("");
  const [lightbox, setLightbox] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const categoryPages = useMemo(() => {
    return pages
      .map((page) => {
        const allSteps = page.submodule.visualWalkthrough || [];
        const displaySteps =
          category === "backoffice"
            ? allSteps.filter(isBackofficeStep)
            : allSteps.filter((step) => !isBackofficeStep(step));
        return { ...page, displaySteps };
      })
      .filter(
        (page) => category !== "backoffice" || page.displaySteps.length > 0,
      );
  }, [category]);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const params = new URLSearchParams(hash);
    const linkedCategory = params.get("category");
    const linkedPage = params.get("page");
    const targetCategory =
      linkedCategory === "frontservices" || linkedCategory === "backoffice"
        ? linkedCategory
        : category;
    if (targetCategory !== category) {
      setCategory(targetCategory);
      return;
    }
    if (linkedPage) {
      const match = categoryPages.findIndex(
        (item) => item.pageId === linkedPage,
      );
      if (match >= 0) setActive(match);
    }
  }, [category, categoryPages]);

  const categoryCounts = useMemo(
    () => ({
      frontservices: pages.length,
      backoffice: pages.filter((page) =>
        (page.submodule.visualWalkthrough || []).some(isBackofficeStep),
      ).length,
    }),
    [],
  );

  const safeActive = Math.min(active, Math.max(categoryPages.length - 1, 0));
  const page = categoryPages[safeActive] || pages[0];
  const { module, submodule, displaySteps = [] } = page;

  useEffect(() => {
    setNoteDraft(notes[page.pageId] || "");
  }, [page.pageId, notes]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setLightbox(null);
      if (!["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
        if (e.altKey && e.key === "ArrowRight") go(1);
        if (e.altKey && e.key === "ArrowLeft") go(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [categoryPages, safeActive]);

  function go(delta) {
    const next = Math.max(
      0,
      Math.min(categoryPages.length - 1, safeActive + delta),
    );
    setActive(next);
    const nextPage = categoryPages[next];
    if (nextPage) {
      const url = new URL(window.location.href);
      url.hash = `category=${category}&page=${encodeURIComponent(nextPage.pageId)}`;
      window.history.replaceState(null, "", url);
    }
    if (nextPage)
      setExpanded(
        (prev) => new Set([...prev, nextPage.module.id || "user-management"]),
      );
    document
      .querySelector(".content-scroll")
      ?.scrollTo({ top: 0, behavior: "smooth" });
    setMobileOpen(false);
  }
  function copyPageLink() {
    const url = new URL(window.location.href);
    url.hash = `category=${category}&page=${encodeURIComponent(page.pageId)}`;
    const link = url.toString();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(link)
        .then(() => setToast("Page link copied to clipboard."))
        .catch(() => window.prompt("Copy this page link:", link));
    } else {
      window.prompt("Copy this page link:", link);
    }
  }
  function choosePage(index) {
    if (index >= 0 && index < categoryPages.length) {
      setActive(index);
      const selectedPage = categoryPages[index];
      const url = new URL(window.location.href);
      url.hash = `category=${category}&page=${encodeURIComponent(selectedPage.pageId)}`;
      window.history.replaceState(null, "", url);
      setExpanded(
        (prev) =>
          new Set([...prev, selectedPage.module.id || "user-management"]),
      );
      document
        .querySelector(".content-scroll")
        ?.scrollTo({ top: 0, behavior: "smooth" });
      setMobileOpen(false);
    }
  }
  function changeCategory(nextCategory) {
    setCategory(nextCategory);
    setActive(0);
    const firstPage = pages[0];
    const url = new URL(window.location.href);
    url.hash = `category=${nextCategory}&page=${encodeURIComponent(firstPage.pageId)}`;
    window.history.replaceState(null, "", url);
    setExpanded(new Set());
    setMobileOpen(false);
  }
  // Screenshots are served directly from the project's public/screenshots folder.
  // Keep the filenames in ossModules.json aligned with the files in that folder.
  function imageFor(item) {
    return item.file ? `/screenshots/${encodeURIComponent(item.file)}` : null;
  }
  function saveNote() {
    const next = { ...notes, [page.pageId]: noteDraft };
    setNotes(next);
    localStorage.setItem("oss-manual-notes", JSON.stringify(next));
    setToast("Training notes saved in this browser.");
  }
  function toggle(id) {
    setExpanded((p) => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }
  const expandAll = () =>
    setExpanded(
      new Set(categoryPages.map((p) => p.module.id || "user-management")),
    );
  const collapseAll = () => setExpanded(new Set());

  return (
    <div className="app-shell">
      <Sidebar
        category={category}
        onCategoryChange={changeCategory}
        categoryCounts={categoryCounts}
        categoryPages={categoryPages}
        active={safeActive}
        onChoosePage={choosePage}
        expanded={expanded}
        toggle={toggle}
        expandAll={expandAll}
        collapseAll={collapseAll}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        totalPages={categoryPages.length}
        nextPageTitle={
          categoryPages[safeActive + 1]?.submodule.title || "End of manual"
        }
        onNextPage={() => go(1)}
        onCopyLink={copyPageLink}
      />
      <main className="main-area">
        <header className="topbar">
          <div className="crumb-wrap">
            <button
              className="icon-btn menu-toggle"
              onClick={() => setMobileOpen(true)}
            >
              <Menu />
            </button>
            <div>
              <div className="breadcrumbs">
                <b>
                  {category === "frontservices"
                    ? "Front Services"
                    : "Back Office"}{" "}
                  · {module.number || "00"}. {module.title}
                </b>
                <span>›</span>
                <strong>{submodule.title}</strong>
              </div>
              <div className="counter">
                Page {safeActive + 1} of {categoryPages.length} ·{" "}
                {submodule.serviceCode || "OSS"}
              </div>
            </div>
          </div>
          <div className="toolbar">
            <button
              className="tool"
              onClick={() => setZoom((z) => Math.max(70, z - 10))}
              title="Zoom out"
            >
              <ZoomOut />
            </button>
            <button className="zoom-value" onClick={() => setZoom(100)}>
              {zoom}%
            </button>
            <button
              className="tool"
              onClick={() => setZoom((z) => Math.min(140, z + 10))}
              title="Zoom in"
            >
              <ZoomIn />
            </button>
            <button
              className="tool"
              onClick={() => window.print()}
              title="Print page"
            >
              <Printer />
            </button>
          </div>
        </header>
        <div className="content-scroll">
          <article className="manual-page" style={{ "--zoom": zoom / 100 }}>
            <div className="page-body">
              <section className="category-intro">
                <strong>
                  {category === "frontservices"
                    ? "Front Services"
                    : "Back Office Workflow"}
                </strong>
                <p>
                  {category === "frontservices"
                    ? "Guidance for citizens and applicants to discover services, review requirements, submit applications, upload documents, make payments and track requests."
                    : "Guidance for authorized service officers to receive cases, claim tasks, validate documents, record decisions, approve requests and complete electronic signatures."}
                </p>
              </section>
              <section className="meta-grid"></section>
              {category === "frontservices" ? (
                <section className="info-grid">
                  <InfoList
                    title="Applicant Eligibility Criteria"
                    items={submodule.eligibility}
                  />
                  <InfoList
                    title="Required Supporting Documents"
                    items={submodule.documents}
                    numbered
                  />
                </section>
              ) : (
                <section className="info-grid">
                  <InfoList
                    title="Responsible Office"
                    items={[module.department || "Authorized service office"]}
                  />
                  <InfoList
                    title="Back-office Responsibilities"
                    items={[
                      ...new Set(
                        displaySteps.flatMap((step) =>
                          (step.callouts || []).map(
                            (callout) => callout.action,
                          ),
                        ),
                      ),
                    ]}
                  />
                </section>
              )}
              <section className="walkthrough">
                <div className="section-heading">
                  <div></div>
                </div>
                {displaySteps.length ? (
                  displaySteps.map((item, idx) => {
                    const src = imageFor(item);
                    return (
                      <div className="step-card" key={`${item.file}`}>
                        <div className="step-head">
                          <div className="step-title">
                            <b>{idx + 1}</b>
                            <strong>{item.step}</strong>
                          </div>
                        </div>
                        <div className="step-content">
                          <div className="image-frame">
                            <img
                              src={src}
                              alt={`${item.step} (${item.file})`}
                              onClick={() =>
                                setLightbox({
                                  src,
                                  title: item.step,
                                  file: item.file,
                                })
                              }
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                                e.currentTarget.parentElement.classList.add(
                                  "image-missing",
                                );
                              }}
                            />
                            <div className="image-missing-message">
                              <ImageIcon size={28} />
                              <b>Image file not found: {item.file}</b>
                              <p>
                                Place this image in{" "}
                                <code>public/screenshots</code> using the exact
                                filename.
                              </p>
                            </div>
                            <button
                              className="popup-btn"
                              onClick={() =>
                                setLightbox({
                                  src,
                                  title: item.step,
                                  file: item.file,
                                })
                              }
                            >
                              Open full size ↗
                            </button>
                          </div>
                          {!!item.callouts?.length && (
                            <div className="table-wrap">
                              <table>
                                <thead>
                                  <tr>
                                    <th>Steps</th>
                                    <th>Follow the Steps</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {item.callouts.map((c, i) => (
                                    <tr key={i}>
                                      <td>
                                        <span className="callout">{c.num}</span>
                                      </td>
                                      <td>{c.action}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="no-capture">
                    <ImageIcon size={30} />
                    <b>{submodule.title} — Portal Screen Capture Slot</b>
                    <p>
                      {submodule.captureStatus
                        ? `Capture tracking status: ${submodule.captureStatus}. Attach the annotated Oromia OSS portal screenshot for ${submodule.serviceCode || "this service"} here.`
                        : `Reserved screen capture frame for ${submodule.serviceCode || "this service"} showing the relevant service workflow.`}
                    </p>
                    <code>
                      SCREEN_ID: {submodule.serviceCode || "OSS"}-SCR-01
                    </code>
                  </div>
                )}
              </section>

              <div className="page-foot">
                <span>Oromia One-Stop Service User Manual</span>
                <span>
                  {submodule.serviceCode || module.code} · {safeActive + 1}/
                  {categoryPages.length}
                </span>
              </div>
            </div>
          </article>
        </div>
        <footer className="bottom-nav">
          <button onClick={() => go(-1)} disabled={safeActive === 0}>
            <ChevronLeft />
            <span>
              <small>Previous Manual Page</small>
              <b>
                {safeActive === 0
                  ? "Start of Manual"
                  : categoryPages[safeActive - 1].submodule.title}
              </b>
            </span>
          </button>
          <div className="page-indicator">
            {safeActive + 1} / {categoryPages.length}
          </div>
          <button
            className="next"
            onClick={() => go(1)}
            disabled={safeActive === categoryPages.length - 1}
          >
            <span>
              <small>Next Manual Page</small>
              <b>
                {safeActive === categoryPages.length - 1
                  ? "End of Manual"
                  : categoryPages[safeActive + 1].submodule.title}
              </b>
            </span>
            <NextIcon />
          </button>
        </footer>
      </main>
      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <button className="lightbox-close" onClick={() => setLightbox(null)}>
            <X />
          </button>
          <div className="lightbox-caption">
            {lightbox.title} · {lightbox.file}
          </div>
          <img
            src={lightbox.src}
            alt={lightbox.title}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}
function Meta({ label, value, hint }) {
  return (
    <div className="meta-card">
      <small>{label}</small>
      <b>{value}</b>
      <span>{hint}</span>
    </div>
  );
}
function InfoList({ title, items = [], numbered = false }) {
  return (
    <div className="info-card">
      <h3>{title}</h3>
      {items?.length ? (
        <ul>
          {items.map((x, i) => (
            <li key={i}>
              {numbered && <code>{String(i + 1).padStart(2, "0")}</code>}
              <span>{x}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="not-provided">
          No {title.toLowerCase()} details were included in the source manual.
        </p>
      )}
    </div>
  );
}
