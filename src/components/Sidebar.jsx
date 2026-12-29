import React, { useMemo, useState } from "react";
import "./Sidebar.css";
import {
  Search,
  ChevronDown,
  ChevronRight,
  X,
  LayoutGrid,
  ClipboardList,
  Copy,
  ChevronRight as NextIcon,
} from "lucide-react";

const CATEGORY_INFO = {
  frontservices: {
    label: "Front Services",
    description: "Citizen-facing services and application submission",
    icon: LayoutGrid,
  },
  backoffice: {
    label: "Back Office",
    description: "Staff queues, verification, approval and e-signature",
    icon: ClipboardList,
  },
};

export default function Sidebar({
  category,
  onCategoryChange,
  categoryCounts,
  categoryPages,
  active,
  onChoosePage,
  expanded,
  toggle,
  expandAll,
  collapseAll,
  mobileOpen,
  setMobileOpen,
  totalPages,
  nextPageTitle,
  onNextPage,
  onCopyLink,
}) {
  const [query, setQuery] = useState("");
  const currentCategory = CATEGORY_INFO[category];

  const groupedModules = useMemo(() => {
    const grouped = new Map();
    categoryPages.forEach((page, pageIndex) => {
      const id = page.module.id || "user-management";
      if (!grouped.has(id)) {
        grouped.set(id, { module: page.module, pages: [] });
      }
      grouped.get(id).pages.push({ page, pageIndex });
    });

    const term = query.trim().toLowerCase();
    return [...grouped.values()]
      .map(({ module, pages }) => ({
        module,
        pages: pages.filter(({ page }) =>
          !term ||
          (module.title || "").toLowerCase().includes(term) ||
          (module.code || "").toLowerCase().includes(term) ||
          (page.submodule.title || "").toLowerCase().includes(term) ||
          (page.submodule.serviceCode || "").toLowerCase().includes(term) ||
          (page.displaySteps || []).some((step) =>
            `${step.step || ""} ${(step.callouts || []).map((c) => c.action).join(" ")}`
              .toLowerCase().includes(term)
          ),
        ),
      }))
      .filter(({ pages }) => pages.length);
  }, [categoryPages, query]);

  const totalModules = groupedModules.length;

  return (
    <>
      {mobileOpen && (
        <div className="backdrop" onClick={() => setMobileOpen(false)} />
      )}
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-row">
            <div>
              <div className="eyebrow">Oromia Integrated One-Stop Service</div>
              <h1>USER MANUAL</h1>
            </div>
            <button
              className="icon-btn mobile-close"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X />
            </button>
          </div>
          <div className="brand-meta">
            <b>{totalModules} Modules · {categoryPages.length} Pages</b>
          </div>
        </div>

        <div className="category-switcher" aria-label="Manual categories">
          {Object.entries(CATEGORY_INFO).map(([key, info]) => {
            const Icon = info.icon;
            return (
              <button
                key={key}
                className={`category-tab ${category === key ? "active" : ""}`}
                onClick={() => {
                  onCategoryChange(key);
                  setQuery("");
                }}
                aria-pressed={category === key}
              >
                <Icon size={17} />
                <span>{info.label}</span>
                <small>{categoryCounts[key] || 0}</small>
              </button>
            );
          })}
        </div>
        <div className="category-description">{currentCategory.description}</div>

        <div className="side-tools">
          <div className="search">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search modules, pages, functions..."
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </div>
          <div className="two-buttons">
            <button onClick={expandAll}>Expand All</button>
            <button onClick={collapseAll}>Collapse All</button>
          </div>
        </div>

        <nav className="tree">
          {groupedModules.map(({ module, pages }) => {
            const id = module.id || "user-management";
            const open = expanded.has(id);
            const selected = pages.some(({ pageIndex }) => pageIndex === active);
            return (
              <section
                className={`tree-module ${selected ? "selected-module" : ""}`}
                key={id}
              >
                <button className="module-toggle" onClick={() => toggle(id)}>
                  <span className="module-num">{module.number || "00"}</span>
                  <span className="module-label">
                    <b>{module.title}</b>
                    <small>{pages.length} {pages.length === 1 ? "page" : "pages"} · {module.code || "OSS"}</small>
                  </span>
                  {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </button>
                {open && (
                  <div className="subtree">
                    {pages.map(({ page, pageIndex }, index) => (
                      <button
                        key={page.pageId}
                        className={`sub-link ${pageIndex === active ? "active" : ""}`}
                        onClick={() => onChoosePage(pageIndex)}
                      >
                        <span>{index + 1}. {page.submodule.title}</span>
                        <small>{page.submodule.serviceCode || "—"}</small>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
          {!groupedModules.length && (
            <div className="empty-search">No matching modules or pages.</div>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-page-meta">
            <strong>Page {active + 1} of {totalPages}</strong>
            <button className="sidebar-copy-link" onClick={onCopyLink} type="button">
              <Copy size={13} /> Copy link
            </button>
          </div>
          <button
            className="sidebar-next-page"
            onClick={onNextPage}
            disabled={active >= totalPages - 1}
            type="button"
          >
            <span className="sidebar-next-label">Next <NextIcon size={14} /></span>
            <span className="sidebar-next-title">{active >= totalPages - 1 ? "End of manual" : nextPageTitle}</span>
          </button>
          <div className="sidebar-footer-brand">
            <span>Oromia OSS Portal Standard</span>
            <b><i /> {currentCategory.label} Manual</b>
          </div>
        </div>
      </aside>
    </>
  );
}
