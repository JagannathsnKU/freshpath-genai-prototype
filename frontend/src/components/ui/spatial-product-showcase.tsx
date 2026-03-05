'use client';

import type { ReactNode } from 'react';
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  AlertTriangle,
  DollarSign,
  Leaf,
  Sliders,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  PieChart,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getDashboardData } from '@/data/mockDashboard';
import type { DashboardData, PriorityItem } from '@/types/dashboard';
import type { LucideIcon } from 'lucide-react';

export type ViewId = 'insights' | 'actions';

// =========================================
// CONFIG
// =========================================

const FRESHPATH_IMAGE =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80';

const ANIMATIONS = {
  container: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.06, delayChildren: 0.1 },
    },
    exit: { opacity: 0, transition: { duration: 0.2 } },
  },
  item: {
    hidden: { opacity: 0, y: 20, filter: 'blur(10px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: { type: 'spring', stiffness: 100, damping: 20 },
    },
    exit: { opacity: 0, y: -10, filter: 'blur(5px)' },
  },
  image: {
    initial: { opacity: 0, scale: 1.5, filter: 'blur(15px)' },
    animate: {
      opacity: 1,
      scale: 1,
      filter: 'blur(0px)',
      transition: { type: 'spring', stiffness: 260, damping: 20 },
    },
    exit: { opacity: 0, scale: 0.6, filter: 'blur(20px)', transition: { duration: 0.25 } },
  },
};

// =========================================
// SUB-COMPONENTS
// =========================================

const BackgroundGradient = ({ isInsights }: { isInsights: boolean }) => (
  <div className="fixed inset-0 pointer-events-none">
    <motion.div
      animate={{
        background: isInsights
          ? 'radial-gradient(circle at 18% 50%, rgba(34, 197, 94, 0.1), transparent 45%)'
          : 'radial-gradient(circle at 82% 50%, rgba(16, 185, 129, 0.12), transparent 45%)',
      }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0"
    />
  </div>
);

const ProductVisual = () => (
  <motion.div layout="position" className="relative group shrink-0 self-center">
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      className="absolute inset-[-12%] rounded-full border border-dashed border-white/10 border-l-emerald-500/50"
    />
    <motion.div
      animate={{ scale: [1, 1.03, 1] }}
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-600 to-teal-900 blur-2xl opacity-40"
    />
    <div className="relative h-56 w-56 sm:h-64 sm:w-64 md:h-72 md:w-72 rounded-full border border-white/5 shadow-2xl flex items-center justify-center overflow-hidden bg-black/20 backdrop-blur-sm">
      <motion.div
        animate={{ y: [-6, 6, -6] }}
        transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }}
        className="relative z-10 w-full h-full flex items-center justify-center"
      >
        <motion.img
          src={FRESHPATH_IMAGE}
          alt="FreshPath"
          variants={ANIMATIONS.image}
          initial="initial"
          animate="animate"
          className="w-full h-full object-cover drop-shadow-[0_16px_40px_rgba(0,0,0,0.5)] rounded-full"
          draggable={false}
        />
      </motion.div>
    </div>
    <motion.div layout="position" className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-zinc-500 bg-zinc-950/80 px-3 py-1.5 rounded-full border border-white/5 backdrop-blur">
        <span className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" />
        FreshPath
      </div>
    </motion.div>
  </motion.div>
);

const MetricCard = ({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
}) => (
  <motion.div
    variants={ANIMATIONS.item}
    className="rounded-xl border border-white/10 bg-zinc-900/50 backdrop-blur-sm p-5 flex flex-col gap-2"
  >
    <div className="flex items-center gap-2 text-zinc-500 text-sm">
      <Icon size={18} />
      <span>{label}</span>
    </div>
    <span className="text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums">{value}</span>
  </motion.div>
);

const PriorityRow = ({ item }: { item: PriorityItem }) => (
  <div className="flex flex-col gap-1.5 py-3 border-b border-white/5 last:border-0">
    <div className="flex items-start justify-between gap-2">
      <span className="font-medium text-zinc-200 text-[15px]">
        {item.productId} — {item.productName}
      </span>
      <span className="text-xs font-mono text-amber-500/90 shrink-0">{item.riskScore} risk</span>
    </div>
    <p className="text-sm text-zinc-500">{item.action}</p>
    <p className="text-xs text-zinc-600">
      On hand {item.onHand} · DOS {item.daysOfSupply} · ${item.marginRiskDollars} at risk ·{' '}
      <em>{item.why}</em>
    </p>
  </div>
);

function formatSuggestionWithBold(text: string): ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((p, i) =>
    i % 2 === 1 ? <strong key={i} className="text-emerald-300">{p}</strong> : p
  );
}

// ---------- Bottom pill switcher (Insights | Actions) ----------
const Switcher = ({
  activeId,
  onToggle,
}: {
  activeId: ViewId;
  onToggle: (id: ViewId) => void;
}) => (
  <div className="fixed bottom-10 inset-x-0 flex justify-center z-50 pointer-events-none">
    <motion.div
      layout
      className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-full bg-zinc-900/90 backdrop-blur-2xl border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/5"
    >
      {(['insights', 'actions'] as const).map((id) => (
        <motion.button
          key={id}
          type="button"
          onClick={() => onToggle(id)}
          whileTap={{ scale: 0.96 }}
          className="relative w-28 h-12 rounded-full flex items-center justify-center text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          {activeId === id && (
            <motion.div
              layoutId="island-surface"
              className="absolute inset-0 rounded-full bg-gradient-to-b from-white/10 to-white/5 shadow-inner"
              transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            />
          )}
          <span
            className={cn(
              'relative z-10 capitalize',
              activeId === id ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
            )}
          >
            {id}
          </span>
        </motion.button>
      ))}
    </motion.div>
  </div>
);

// =========================================
// MAIN COMPONENT
// =========================================

export interface StoreOption {
  value: string;
  label: string;
}

export interface FreshPathDashboardProps {
  storeOptions: StoreOption[];
  className?: string;
}

export default function FreshPathDashboard({
  storeOptions,
  className,
}: FreshPathDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewId, setViewId] = useState<ViewId>('insights');
  const [selectedStore, setSelectedStore] = useState(storeOptions[0]?.value ?? '');
  const [asOfDate, setAsOfDate] = useState('2025-02-25');
  const [lookbackDays, setLookbackDays] = useState(28);
  const [spoilageDays, setSpoilageDays] = useState(90);

  const data = useMemo<DashboardData>(
    () => getDashboardData(selectedStore, asOfDate, lookbackDays, spoilageDays),
    [selectedStore, asOfDate, lookbackDays, spoilageDays]
  );

  const isInsights = viewId === 'insights';

  return (
    <div
      className={cn(
        'relative min-h-screen w-full bg-black text-zinc-100 overflow-hidden selection:bg-zinc-800 flex flex-col',
        className
      )}
    >
      <BackgroundGradient isInsights={isInsights} />

      {/* Collapsible sidebar: pop-out tab on left to open/close */}
      <motion.button
        type="button"
        aria-label={sidebarOpen ? 'Close settings' : 'Open settings'}
        onClick={() => setSidebarOpen((o) => !o)}
        className={cn(
          'fixed z-30 flex items-center justify-center w-10 h-20 rounded-r-lg border border-l-0 border-white/10 bg-zinc-900/95 backdrop-blur-xl text-zinc-400 hover:text-emerald-400 hover:bg-zinc-800/95 transition-colors',
          sidebarOpen ? 'left-64' : 'left-0'
        )}
        initial={false}
        animate={{ left: sidebarOpen ? 256 : 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        {sidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
      </motion.button>

      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 256 : 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed left-0 top-0 bottom-0 z-20 flex flex-col bg-zinc-950/95 backdrop-blur-xl border-r border-white/10 overflow-hidden"
      >
        <div className="w-64 min-w-64 p-4 overflow-y-auto flex flex-col h-full">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-white">🥬 FreshPath</h2>
            <p className="text-xs text-emerald-400/90 font-semibold mt-0.5">AI Shrink & Spoilage Prediction</p>
          </div>
          <p className="text-xs text-zinc-500 mb-4">
            AI predicts shrink and spoilage risk to protect margin.
          </p>

          <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5 block">
            Store
          </label>
          <select
            value={selectedStore}
            onChange={(e) => setSelectedStore(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 mb-4"
          >
            {storeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5 block">
            As-of date
          </label>
          <input
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 mb-4"
          />

          <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5 block">
            Sales lookback (days)
          </label>
          <input
            type="range"
            min={7}
            max={56}
            step={7}
            value={lookbackDays}
            onChange={(e) => setLookbackDays(Number(e.target.value))}
            className="w-full h-2 rounded-full bg-zinc-800 accent-emerald-500 mb-2"
          />
          <p className="text-xs text-zinc-500 mb-4">{lookbackDays} days</p>

          <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1.5 block">
            Spoilage lookback (days)
          </label>
          <input
            type="range"
            min={30}
            max={180}
            step={15}
            value={spoilageDays}
            onChange={(e) => setSpoilageDays(Number(e.target.value))}
            className="w-full h-2 rounded-full bg-zinc-800 accent-emerald-500 mb-2"
          />
          <p className="text-xs text-zinc-500 mb-4">{spoilageDays} days</p>

          <div className="mt-auto pt-4 border-t border-white/10">
            <p className="text-xs text-zinc-600">
              Change store or date to refresh recommendations.
            </p>
          </div>
        </div>
      </motion.aside>

      {/* Main content */}
      <motion.main
        initial={false}
        animate={{ paddingLeft: sidebarOpen ? 256 : 48 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="relative z-10 flex-1 pr-6 pl-0 py-0 pb-24 overflow-y-auto min-h-screen"
      >
        {/* Top bar: always-visible branding */}
        <header className={cn(
          'sticky top-0 z-40 flex items-center gap-3 px-0 py-4 pb-6 mr-6 bg-black/40 backdrop-blur-sm -mx-0',
          isInsights ? 'ml-28 md:ml-44' : 'ml-12 md:ml-20'
        )}>
          <span className="text-lg font-bold text-white">🥬 FreshPath</span>
          <span className="text-zinc-500">·</span>
          <span className="text-sm font-semibold text-emerald-400/95">AI Shrink & Spoilage Prediction</span>
        </header>
        <div
          className={cn(
            'grid w-full max-w-7xl mx-auto grid-cols-1 gap-10 md:gap-14 items-start md:pt-8',
            isInsights ? 'md:grid-cols-[auto_1fr] ml-28 md:ml-44' : 'md:grid-cols-[1fr_auto] ml-12 md:ml-20'
          )}
        >
          {/* Left column: circle + priorities (Insights) or content first (Actions) */}
          <div className={cn('flex flex-col gap-8 w-full md:max-w-[440px]', !isInsights && 'md:order-2')}>
            <div className="flex justify-center md:justify-start md:pt-2">
              <ProductVisual />
            </div>
            <motion.div
              variants={ANIMATIONS.container}
              initial="hidden"
              animate="visible"
              className="w-full bg-zinc-900/40 p-6 sm:p-8 rounded-2xl border border-white/5 backdrop-blur-sm space-y-6 mt-6 md:mt-10"
            >
              <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Priorities</h3>
              <div>
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Do first</h4>
                {data.doFirst.length === 0 ? (
                  <p className="text-zinc-500 text-sm">No high-risk SKUs.</p>
                ) : (
                  <div className="space-y-0">
                    {data.doFirst.map((item) => (
                      <PriorityRow key={item.productId} item={item} />
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Then monitor</h4>
                {data.thenMonitor.length === 0 ? (
                  <p className="text-zinc-500 text-sm">Nothing in the watch band.</p>
                ) : (
                  <div className="space-y-0">
                    {data.thenMonitor.map((item) => (
                      <PriorityRow key={item.productId} item={item} />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Transfer suggestions (Insights only) — left column under priorities */}
            {isInsights && data.transferSuggestions && data.transferSuggestions.length > 0 && (
              <motion.div
                variants={ANIMATIONS.item}
                initial="hidden"
                animate="visible"
                className="w-full p-6 sm:p-7 rounded-2xl bg-zinc-900/40 border border-white/5"
              >
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Transfer suggestions</h4>
                <ul className="space-y-3 text-sm text-zinc-400">
                  {data.transferSuggestions.map((t, i) => (
                    <li key={i} className="flex justify-between py-2 border-b border-white/5 last:border-0">
                      <span className="text-zinc-300">{t.productName}</span>
                      <span>Store {t.fromStore} → {t.toStore} · {t.suggestUnits} u</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}

            {/* SKUs <7 days supply (Actions only) — left column under priorities */}
            {!isInsights && data.skusApproachingExpiry !== undefined && (
              <motion.div
                variants={ANIMATIONS.item}
                initial="hidden"
                animate="visible"
                className="w-full p-5 rounded-xl bg-zinc-900/40 border border-white/5 flex items-center justify-between"
              >
                <span className="flex items-center gap-2 text-zinc-400">
                  <Clock size={18} />
                  <span className="text-xs font-bold uppercase tracking-wider">SKUs &lt;7 days supply</span>
                </span>
                <span className={cn(
                  'text-lg font-bold font-mono',
                  data.skusApproachingExpiry > 5 ? 'text-amber-400' : 'text-emerald-400'
                )}>
                  {data.skusApproachingExpiry}
                </span>
              </motion.div>
            )}
          </div>

          {/* Right column: content — different per view */}
          <motion.div
            layout="position"
            className={cn(
              'w-full min-w-0 flex flex-col gap-7',
              isInsights ? 'max-w-3xl' : 'max-w-2xl',
              !isInsights && 'md:order-1'
            )}
          >
            <AnimatePresence mode="wait">
              {viewId === 'insights' && (
                <motion.div
                  key="insights"
                  variants={ANIMATIONS.container}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex flex-col gap-7"
                >
                  <motion.div variants={ANIMATIONS.item} className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">AI Shrink & Spoilage Prediction</span>
                  </motion.div>
                  <motion.h2 variants={ANIMATIONS.item} className="text-sm font-bold uppercase tracking-[0.2em] text-zinc-500">
                    Analysis for {data.storeLabel}
                  </motion.h2>
                  <motion.p variants={ANIMATIONS.item} className="text-xs text-zinc-500 mb-2">
                    As of {data.asOfDate} · {lookbackDays}d sales, {spoilageDays}d spoilage
                  </motion.p>

                  {/* One-liner insight */}
                  {data.insightOneLiner && (
                    <motion.p
                      variants={ANIMATIONS.item}
                      className="text-lg font-semibold text-emerald-300/95 border-l-2 border-emerald-500/60 pl-5 py-2"
                    >
                      {data.insightOneLiner}
                    </motion.p>
                  )}

                  {/* Top recommendation */}
                  <motion.p variants={ANIMATIONS.item} className="text-sm font-semibold text-zinc-300">
                    Full recommendation
                  </motion.p>
                  <motion.div
                    key={data.suggestion.slice(0, 80)}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="w-full bg-zinc-900/40 p-6 sm:p-8 rounded-2xl border border-white/5 backdrop-blur-sm"
                  >
                    <div className="text-zinc-300 text-[15px] sm:text-base leading-relaxed">
                      {formatSuggestionWithBold(data.suggestion)}
                    </div>
                    <div className="pt-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      <Sliders size={14} />
                      <span>Based on your filters</span>
                      <ChevronRight size={14} />
                    </div>
                  </motion.div>

                  <motion.p variants={ANIMATIONS.item} className="text-xs font-semibold text-zinc-500">
                    Store snapshot
                  </motion.p>
                  <motion.div variants={ANIMATIONS.item} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <MetricCard label="SKUs" value={data.snapshot.skuCount.toLocaleString()} icon={Package} />
                    <MetricCard label="High-risk (≥75)" value={data.snapshot.highRiskCount} icon={AlertTriangle} />
                    <MetricCard label="Margin at risk ($)" value={data.snapshot.marginAtRiskDollars.toLocaleString()} icon={DollarSign} />
                    <MetricCard label="Perishable" value={data.snapshot.perishableCount} icon={Leaf} />
                  </motion.div>

                  {/* Risk trend */}
                  {data.riskTrend && (
                    <motion.div variants={ANIMATIONS.item} className="w-full p-5 rounded-xl bg-zinc-900/40 border border-white/5 flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Risk trend</span>
                      <span className="flex items-center gap-2">
                        {data.riskTrend === 'up' && <TrendingUp size={18} className="text-amber-500" />}
                        {data.riskTrend === 'down' && <TrendingDown size={18} className="text-emerald-500" />}
                        {data.riskTrend === 'flat' && <Minus size={18} className="text-zinc-500" />}
                        <span className={cn(
                          'text-sm font-semibold',
                          data.riskTrend === 'up' && 'text-amber-400',
                          data.riskTrend === 'down' && 'text-emerald-400',
                          data.riskTrend === 'flat' && 'text-zinc-400'
                        )}>
                          {data.riskTrend === 'up' ? 'Up vs prior period' : data.riskTrend === 'down' ? 'Down vs prior period' : 'Flat vs prior period'}
                        </span>
                      </span>
                    </motion.div>
                  )}

                  <motion.div
                    variants={ANIMATIONS.item}
                    className="w-full p-6 sm:p-7 rounded-2xl bg-zinc-900/40 border border-white/5 text-sm text-zinc-500 leading-relaxed"
                  >
                    <strong className="text-zinc-400">How the AI decides:</strong> Risk score blends days of supply, velocity, spoilage history, and perishability. Transparent so you can act with confidence.
                  </motion.div>
                </motion.div>
              )}

              {viewId === 'actions' && (
                <motion.div
                  key="actions"
                  variants={ANIMATIONS.container}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex flex-col gap-7"
                >
                  <motion.div variants={ANIMATIONS.item} className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">AI Shrink & Spoilage Prediction</span>
                  </motion.div>
                  <motion.h2 variants={ANIMATIONS.item} className="text-lg font-bold text-white">
                    What to do today
                  </motion.h2>
                  <motion.p variants={ANIMATIONS.item} className="text-sm text-zinc-500">
                    Action checklist for {data.storeLabel} · As of {data.asOfDate}
                  </motion.p>

                  <motion.div variants={ANIMATIONS.item} className="w-full p-6 rounded-2xl bg-zinc-900/40 border border-white/5">
                    <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Do first</h4>
                    {data.doFirst.length === 0 ? (
                      <p className="text-zinc-500 text-sm">No high-risk SKUs. Check Insights for trends.</p>
                    ) : (
                      <ul className="space-y-4">
                        {data.doFirst.map((item) => (
                          <li key={item.productId} className="flex flex-col gap-1 py-3 border-b border-white/5 last:border-0">
                            <span className="font-semibold text-zinc-200">{item.productName}</span>
                            <span className="text-sm text-emerald-400">{item.action}</span>
                            <span className="text-xs text-zinc-500">On hand {item.onHand} · DOS {item.daysOfSupply} · ${item.marginRiskDollars} at risk</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>

                  {data.transferSuggestions && data.transferSuggestions.length > 0 && (
                    <motion.div variants={ANIMATIONS.item} className="w-full p-6 rounded-2xl bg-zinc-900/40 border border-white/5">
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Transfers to create</h4>
                      <ul className="space-y-3">
                        {data.transferSuggestions.map((t, i) => (
                          <li key={i} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                            <span className="text-zinc-300">{t.productName}</span>
                            <span className="text-sm text-emerald-400">Store {t.fromStore} → {t.toStore} · {t.suggestUnits} u</span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}

                  {/* Risk drivers */}
                  {data.riskDrivers && (
                    <motion.div variants={ANIMATIONS.item} className="w-full p-6 rounded-2xl bg-zinc-900/40 border border-white/5">
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Risk score drivers</h4>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex justify-between py-2 border-b border-white/5">
                          <span className="text-zinc-500">Days of supply</span>
                          <span className="text-emerald-400 font-mono">{data.riskDrivers.daysOfSupply}%</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-white/5">
                          <span className="text-zinc-500">Velocity</span>
                          <span className="text-emerald-400 font-mono">{data.riskDrivers.velocity}%</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-white/5">
                          <span className="text-zinc-500">Spoilage history</span>
                          <span className="text-emerald-400 font-mono">{data.riskDrivers.spoilageHistory}%</span>
                        </div>
                        <div className="flex justify-between py-2 border-b border-white/5">
                          <span className="text-zinc-500">Perishability</span>
                          <span className="text-emerald-400 font-mono">{data.riskDrivers.perishability}%</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* At-risk categories */}
                  {data.atRiskCategories && data.atRiskCategories.length > 0 && (
                    <motion.div variants={ANIMATIONS.item} className="w-full p-6 rounded-2xl bg-zinc-900/40 border border-white/5">
                      <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <PieChart size={14} />
                        Margin at risk by category
                      </h4>
                      <ul className="space-y-2">
                        {data.atRiskCategories.map((c, i) => (
                          <li key={i} className="flex justify-between py-2 border-b border-white/5 last:border-0 text-sm">
                            <span className="text-zinc-300">{c.category}</span>
                            <span className="text-amber-400 font-mono">${c.marginAtRisk.toLocaleString()}</span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}

                  <motion.div variants={ANIMATIONS.item} className="text-sm text-zinc-500 italic">
                    Switch to Insights for full analysis and recommendations.
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </motion.main>

      <Switcher activeId={viewId} onToggle={setViewId} />
    </div>
  );
}
