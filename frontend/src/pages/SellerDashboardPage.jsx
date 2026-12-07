import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getSellerDashboard } from "../api/sellerDashboard.api";
import { submitCarForReview, markCarAsSold, deleteCar } from "../api/cars.api";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1").replace(
  /\/api\/v1\/?$/,
  ""
);

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80";

function formatPKR(val) {
  if (typeof val !== "number" || Number.isNaN(val)) return "PKR 0";
  if (val >= 10000000) {
    const cr = (val / 10000000).toFixed(2);
    return `PKR ${cr.endsWith(".00") ? cr.slice(0, -3) : cr} Cr`;
  }
  if (val >= 100000) {
    const lac = (val / 100000).toFixed(2);
    return `PKR ${lac.endsWith(".00") ? lac.slice(0, -3) : lac} Lac`;
  }
  return `PKR ${val.toLocaleString()}`;
}

function resolveImg(raw) {
  if (!raw) return FALLBACK_IMAGE;
  return raw.startsWith("http") ? raw : `${API_ORIGIN}${raw}`;
}

const STATUS_BADGES = {
  published: {
    label: "Published",
    cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  pending_review: {
    label: "Pending Review",
    cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  draft: {
    label: "Draft",
    cls: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20",
  },
  rejected: {
    label: "Rejected",
    cls: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  },
  sold: {
    label: "Sold",
    cls: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  },
};

export default function SellerDashboardPage({ onOpenAuth }) {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [activeTab, setActiveTab] = useState("listings"); // 'listings' | 'inquiries' | 'inspections'
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [dashboard, setDashboard] = useState({
    sellerProfile: null,
    stats: {
      totalListings: 0,
      publishedCount: 0,
      pendingCount: 0,
      draftCount: 0,
      rejectedCount: 0,
      soldCount: 0,
      totalInquiries: 0,
      unreadInquiries: 0,
      totalFavorites: 0,
      totalInspections: 0,
      publishedPortfolioValue: 0,
    },
    counts: { all: 0, published: 0, pending_review: 0, draft: 0, rejected: 0, sold: 0 },
    listings: [],
    inquiries: [],
    inspections: [],
  });

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getSellerDashboard();
      if (res) {
        setDashboard({
          sellerProfile: res.sellerProfile || null,
          stats: res.stats || {},
          counts: res.counts || {},
          listings: Array.isArray(res.listings) ? res.listings : [],
          inquiries: Array.isArray(res.inquiries) ? res.inquiries : [],
          inspections: Array.isArray(res.inspections) ? res.inspections : [],
        });
      }
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Failed to load seller dashboard" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLoading(false);
      return;
    }
    if (isAuthenticated) {
      loadDashboard();
    }
  }, [isAuthenticated, authLoading, loadDashboard]);

  const handleSubmitReview = async (carId) => {
    try {
      setActionBusyId(carId);
      setFeedback(null);
      await submitCarForReview(carId);
      setFeedback({ type: "success", text: "Listing submitted for admin review." });
      await loadDashboard();
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not submit listing." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleMarkSold = async (carId, title) => {
    if (!window.confirm(`Mark "${title}" as SOLD?`)) return;
    try {
      setActionBusyId(carId);
      setFeedback(null);
      await markCarAsSold(carId);
      setFeedback({ type: "success", text: `"${title}" marked as sold.` });
      await loadDashboard();
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not mark listing as sold." });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteDraft = async (carId, title) => {
    if (!window.confirm(`Delete "${title}" permanently?`)) return;
    try {
      setActionBusyId(carId);
      setFeedback(null);
      await deleteCar(carId);
      setFeedback({ type: "success", text: `"${title}" deleted.` });
      await loadDashboard();
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Could not delete listing." });
    } finally {
      setActionBusyId(null);
    }
  };

  const filteredListings = useMemo(() => {
    return (dashboard.listings || []).filter((car) => {
      if (statusFilter !== "all" && car.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${car.title || ""} ${car.make || ""} ${car.model || ""} ${car.city || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dashboard.listings, statusFilter, searchQuery]);

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="p-8 rounded-3xl bg-surface-container-lowest border border-outline-variant/30 shadow-lg space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">storefront</span>
          </div>
          <h1 className="text-2xl font-bold text-on-surface">Sign in to view your Seller Dashboard</h1>
          <p className="text-sm text-on-surface-variant max-w-md mx-auto">
            Track your published vehicles, buyer inquiries, inspection bookings, and sales lifecycle in one place.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth?.()}
            className="px-6 py-2.5 rounded-xl bg-primary text-on-primary font-semibold text-sm shadow-md hover:opacity-95 transition-opacity"
          >
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider mb-1.5">
            <span className="material-symbols-outlined text-xs">storefront</span>
            Seller Workspace
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-on-surface tracking-tight">
            Seller Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
            Manage your vehicle listings, monitor buyer saves &amp; inquiries, and track 204-point inspections.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/sell"
            className="px-4 py-2.5 rounded-xl bg-primary hover:opacity-95 text-on-primary text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-md transition-all"
          >
            <span className="material-symbols-outlined text-lg">add_circle</span>
            <span>Post New Car</span>
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between ${
            feedback.type === "error"
              ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="p-1">
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {[
          {
            label: "Published Cars",
            value: dashboard.stats.publishedCount || 0,
            sub: `${dashboard.stats.soldCount || 0} sold`,
            icon: "directions_car",
            tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
          },
          {
            label: "Pending & Drafts",
            value: (dashboard.stats.pendingCount || 0) + (dashboard.stats.draftCount || 0),
            sub: `${dashboard.stats.rejectedCount || 0} rejected`,
            icon: "pending_actions",
            tone: "text-amber-600 dark:text-amber-400 bg-amber-500/10",
          },
          {
            label: "Buyer Inquiries",
            value: dashboard.stats.totalInquiries || 0,
            sub: `${dashboard.stats.unreadInquiries || 0} unread`,
            icon: "forum",
            tone: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10",
          },
          {
            label: "Buyer Saves",
            value: dashboard.stats.totalFavorites || 0,
            sub: `${dashboard.stats.totalInspections || 0} inspections`,
            icon: "favorite",
            tone: "text-rose-600 dark:text-rose-400 bg-rose-500/10",
          },
          {
            label: "Live Inventory Value",
            value: formatPKR(dashboard.stats.publishedPortfolioValue || 0),
            sub: "Published listings",
            icon: "payments",
            tone: "text-primary bg-primary/10",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-sm flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                {kpi.label}
              </span>
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.tone}`}>
                <span className="material-symbols-outlined text-lg">{kpi.icon}</span>
              </span>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-on-surface">{kpi.value}</div>
              <div className="text-[11px] text-on-surface-variant mt-0.5">{kpi.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/30 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: "listings", label: `My Listings (${dashboard.counts.all || 0})`, icon: "garage" },
            {
              id: "inquiries",
              label: `Inquiries (${dashboard.inquiries.length})`,
              icon: "forum",
            },
            {
              id: "inspections",
              label: `Inspections (${dashboard.inspections.length})`,
              icon: "verified_user",
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeTab === tab.id
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant/30"
              }`}
            >
              <span className="material-symbols-outlined text-base">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {activeTab === "listings" && (
          <div className="relative w-full sm:w-64">
            <span className="material-symbols-outlined text-base text-outline absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter listings..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/30 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-on-surface-variant">
          <span className="material-symbols-outlined animate-spin text-3xl text-primary">
            progress_activity
          </span>
          <span className="text-xs font-medium">Loading seller workspace...</span>
        </div>
      ) : activeTab === "listings" ? (
        <div className="space-y-4">
          {/* Status Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              ["all", `All (${dashboard.counts.all || 0})`],
              ["published", `Published (${dashboard.counts.published || 0})`],
              ["pending_review", `Pending (${dashboard.counts.pending_review || 0})`],
              ["draft", `Drafts (${dashboard.counts.draft || 0})`],
              ["rejected", `Rejected (${dashboard.counts.rejected || 0})`],
              ["sold", `Sold (${dashboard.counts.sold || 0})`],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                  statusFilter === key
                    ? "bg-primary/15 text-primary border-primary/40"
                    : "bg-surface-container-lowest text-on-surface-variant border-outline-variant/30 hover:text-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredListings.length === 0 ? (
            <div className="p-10 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 text-center space-y-3">
              <span className="material-symbols-outlined text-4xl text-outline">directions_car</span>
              <p className="text-sm font-semibold text-on-surface">No listings match this filter</p>
              <Link
                to="/sell"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold"
              >
                <span className="material-symbols-outlined text-base">add</span>
                Create a Listing
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredListings.map((car) => {
                const badge = STATUS_BADGES[car.status] || STATUS_BADGES.draft;
                const isBusy = actionBusyId === car.id;
                return (
                  <div
                    key={car.id}
                    className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <img
                        src={resolveImg(car.image)}
                        alt={car.title}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = FALLBACK_IMAGE;
                        }}
                        className="w-24 h-20 rounded-xl object-cover shrink-0 bg-surface-container"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-sm text-on-surface truncate">{car.title}</h3>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-primary">{formatPKR(car.price)}</div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-on-surface-variant">
                          <span>
                            {car.city || "Lahore"} • {car.year} • {car.transmission}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">forum</span>
                            {car.inquiryCount} inquiries
                            {car.unreadInquiryCount > 0 && (
                              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-bold">
                                {car.unreadInquiryCount} new
                              </span>
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">favorite</span>
                            {car.favoritesCount} saves
                          </span>
                          {car.inspectionScore && (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                              <span className="material-symbols-outlined text-xs">verified</span>
                              {car.inspectionScore}/10
                            </span>
                          )}
                        </div>
                        {car.status === "rejected" && car.rejectionReason && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400">
                            Reason: {car.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Row Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        to={`/cars/${car.id}`}
                        className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-on-surface transition-colors"
                      >
                        View
                      </Link>
                      {(car.status === "draft" || car.status === "rejected") && (
                        <>
                          <Link
                            to={`/sell?edit=${car.id}`}
                            className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-on-surface transition-colors"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSubmitReview(car.id)}
                            className="px-3 py-1.5 rounded-lg bg-primary hover:opacity-90 disabled:opacity-50 text-on-primary text-xs font-semibold transition-opacity"
                          >
                            {isBusy ? "Working..." : "Submit for Review"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteDraft(car.id, car.title)}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors"
                          >
                            Delete
                          </button>
                        </>
                      )}
                      {car.status === "published" && (
                        <>
                          <Link
                            to={`/inspections?carId=${car.id}#book-inspection`}
                            className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-primary transition-colors"
                          >
                            Inspect
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleMarkSold(car.id, car.title)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                          >
                            {isBusy ? "Updating..." : "Mark Sold"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === "inquiries" ? (
        dashboard.inquiries.length === 0 ? (
          <div className="p-10 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 text-center space-y-2">
            <span className="material-symbols-outlined text-4xl text-outline">forum</span>
            <p className="text-sm font-semibold text-on-surface">No buyer inquiries yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {dashboard.inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveImg(inq.carImage)}
                    alt={inq.carTitle}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = FALLBACK_IMAGE;
                    }}
                    className="w-16 h-14 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-xs sm:text-sm text-on-surface truncate">
                        {inq.buyerName}
                      </h4>
                      {inq.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold">
                          {inq.unreadCount} new
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-primary truncate">{inq.carTitle}</p>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">{inq.lastMessage}</p>
                  </div>
                </div>
                <Link
                  to={inq.link}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-sm">chat</span>
                  Reply in Chat
                </Link>
              </div>
            ))}
          </div>
        )
      ) : dashboard.inspections.length === 0 ? (
        <div className="p-10 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 text-center space-y-2">
          <span className="material-symbols-outlined text-4xl text-outline">verified_user</span>
          <p className="text-sm font-semibold text-on-surface">No inspections scheduled for your cars yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {dashboard.inspections.map((ins) => (
            <div
              key={ins.id}
              className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={resolveImg(ins.carImage)}
                  alt={ins.carTitle}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = FALLBACK_IMAGE;
                  }}
                  className="w-16 h-14 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-xs sm:text-sm text-on-surface truncate">{ins.carTitle}</h4>
                  <p className="text-[11px] text-on-surface-variant">
                    {ins.hubName} ({ins.hubCity}) • {ins.timeSlot}
                  </p>
                  <p className="text-[11px] text-on-surface-variant">
                    Requested by {ins.requesterName} • Status:{" "}
                    <span className="font-semibold capitalize text-on-surface">{ins.status}</span>
                    {typeof ins.score === "number" ? ` • Score: ${ins.score}/10 (${ins.grade})` : ""}
                  </p>
                </div>
              </div>
              {ins.carId && (
                <Link
                  to={`/cars/${ins.carId}`}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-xs font-semibold text-on-surface"
                >
                  View Listing
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

