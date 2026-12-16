'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ArrowLeft,
  RotateCcw,
  UserPlus,
  Info,
  X,
  Copy,
  Check,
  GitFork,
  Users,
  Award,
  Calendar,
  Eye,
  EyeOff,
  ArrowUpRight,
  Layers,
} from 'lucide-react';

export interface GenealogyNode {
  id: string;
  userCode: string;
  name: string;
  rank?: string;
  isActive: boolean;
  activatedAt?: string | null;
  createdAt?: string | null;
  placementPosition?: 'LEFT' | 'RIGHT' | null;
  placementParentId?: string | null;
  placementParentCode?: string | null;
  placementParentName?: string | null;
  sponsorCode?: string | null;
  sponsorName?: string | null;
  leftVolumePV?: number;
  rightVolumePV?: number;
  leftCarryForwardPV?: number;
  rightCarryForwardPV?: number;
  totalMatchingPaidPV?: number;
  directBusinessPV?: number;
  rewardPointsRP?: number;
  carryLeftPV?: number;
  carryRightPV?: number;
  matchedPV?: number;
  totalLeftPV?: number;
  totalRightPV?: number;
  leftBV?: number;
  rightBV?: number;
  totalTeamBV?: number;
  leftTeamCount?: number;
  rightTeamCount?: number;
  directTeamCount?: number;
  activeDirectCount?: number;
  children?: {
    left: GenealogyNode | null;
    right: GenealogyNode | null;
  } | null;
}

interface BinaryGenealogyTreeProps {
  mode: 'member' | 'admin';
  title: string;
  subtitle: string;
  fallbackBackHref: string;
  unauthorizedRedirect: string;
  initialRootCode?: string;
  showResetButton?: boolean;
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getNodeMetrics(node: GenealogyNode) {
  const carryLeft =
    node.carryLeftPV !== undefined
      ? node.carryLeftPV
      : (node.leftVolumePV || 0) + (node.leftCarryForwardPV || 0);
  const carryRight =
    node.carryRightPV !== undefined
      ? node.carryRightPV
      : (node.rightVolumePV || 0) + (node.rightCarryForwardPV || 0);
  const matchedPV = node.matchedPV ?? node.totalMatchingPaidPV ?? 0;
  const totalLeft = node.totalLeftPV ?? carryLeft + matchedPV;
  const totalRight = node.totalRightPV ?? carryRight + matchedPV;

  return {
    carryLeft,
    carryRight,
    matchedPV,
    totalLeft,
    totalRight,
  };
}

function BranchConnector({
  hasLeftNode,
  hasRightNode,
  showLeftSlot,
  showRightSlot,
}: {
  hasLeftNode: boolean;
  hasRightNode: boolean;
  showLeftSlot: boolean;
  showRightSlot: boolean;
}) {
  if (!showLeftSlot && !showRightSlot) return null;

  const hasAnySolidChild = hasLeftNode || hasRightNode;

  return (
    <div className="relative w-full h-12 select-none pointer-events-none">
      {/* Vertical stem down from parent bottom-center (50%) */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 top-0 h-[25px] ${
          hasAnySolidChild
            ? 'w-[2px] bg-white/90'
            : 'w-0 border-l-2 border-dashed border-white/25'
        }`}
      />

      {/* Horizontal bus toward Left child (25% .. 50%) */}
      {showLeftSlot && (
        <div
          className={`absolute top-[23px] left-[25%] w-[calc(25%+1px)] ${
            hasLeftNode
              ? 'h-[2px] bg-white/90'
              : 'h-0 border-t-2 border-dashed border-white/25'
          }`}
        />
      )}

      {/* Horizontal bus toward Right child (50% .. 75%) */}
      {showRightSlot && (
        <div
          className={`absolute top-[23px] left-[calc(50%-1px)] w-[calc(25%+1px)] ${
            hasRightNode
              ? 'h-[2px] bg-white/90'
              : 'h-0 border-t-2 border-dashed border-white/25'
          }`}
        />
      )}

      {/* Vertical drop + arrowhead onto Left child center (25%) */}
      {showLeftSlot && (
        <div className="absolute left-[25%] -translate-x-1/2 top-[23px] flex flex-col items-center">
          <div
            className={
              hasLeftNode
                ? 'w-[2px] h-[17px] bg-white/90'
                : 'w-0 h-[17px] border-l-2 border-dashed border-white/25'
            }
          />
          <svg
            width="12"
            height="8"
            viewBox="0 0 12 8"
            className="block -mt-[1px]"
            aria-hidden="true"
          >
            <polygon
              points="6,8 0,0 12,0"
              fill={hasLeftNode ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.28)'}
            />
          </svg>
        </div>
      )}

      {/* Vertical drop + arrowhead onto Right child center (75%) */}
      {showRightSlot && (
        <div className="absolute left-[75%] -translate-x-1/2 top-[23px] flex flex-col items-center">
          <div
            className={
              hasRightNode
                ? 'w-[2px] h-[17px] bg-white/90'
                : 'w-0 h-[17px] border-l-2 border-dashed border-white/25'
            }
          />
          <svg
            width="12"
            height="8"
            viewBox="0 0 12 8"
            className="block -mt-[1px]"
            aria-hidden="true"
          >
            <polygon
              points="6,8 0,0 12,0"
              fill={hasRightNode ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.28)'}
            />
          </svg>
        </div>
      )}
    </div>
  );
}

export default function BinaryGenealogyTree({
  mode,
  title,
  subtitle,
  fallbackBackHref,
  unauthorizedRedirect,
  initialRootCode = '',
  showResetButton = true,
}: BinaryGenealogyTreeProps) {
  const router = useRouter();
  const [treeData, setTreeData] = useState<GenealogyNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchCode, setSearchCode] = useState(initialRootCode);
  const [history, setHistory] = useState<string[]>([]);
  const [infoNode, setInfoNode] = useState<GenealogyNode | null>(null);
  const [showVacantSlots, setShowVacantSlots] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  const historyRef = useRef<string[]>([]);
  const pushedDepthRef = useRef<number>(0);
  const treeDataRef = useRef<GenealogyNode | null>(null);
  const defaultRootCodeRef = useRef<string>('');
  const initialRootCodeRef = useRef<string>(initialRootCode);

  const updateHistory = useCallback((next: string[]) => {
    historyRef.current = next;
    setHistory(next);
  }, []);

  const fetchTree = useCallback(
    async (code?: string): Promise<boolean> => {
      setLoading(true);
      setError('');
      try {
        const cleanCode = code?.trim().toUpperCase();
        const url = cleanCode
          ? `/api/genealogy/binary?userCode=${encodeURIComponent(cleanCode)}`
          : '/api/genealogy/binary';
        const res = await fetch(url);
        if (res.status === 401) {
          window.location.href = unauthorizedRedirect;
          return false;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load binary tree');
        if (!cleanCode && data.tree?.userCode) {
          defaultRootCodeRef.current = data.tree.userCode;
        }
        treeDataRef.current = data.tree;
        setTreeData(data.tree);
        return true;
      } catch (err: any) {
        setError(err.message || 'Error loading genealogy tree');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [unauthorizedRedirect]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoot = (
      params.get('userCode') ||
      params.get('root') ||
      initialRootCodeRef.current ||
      ''
    )
      .trim()
      .toUpperCase();

    if (urlRoot) {
      setSearchCode(urlRoot);
    }

    // Seed initial history state while preserving Next.js internal state fields
    window.history.replaceState(
      {
        ...(window.history.state || {}),
        sgmGenealogyRoot: urlRoot,
        sgmGenealogyStack: [],
      },
      '',
      window.location.href
    );

    fetchTree(urlRoot || undefined);

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state && 'sgmGenealogyRoot' in state) {
        const target = typeof state.sgmGenealogyRoot === 'string' ? state.sgmGenealogyRoot : '';
        const restoredStack = Array.isArray(state.sgmGenealogyStack)
          ? state.sgmGenealogyStack
          : [];
        pushedDepthRef.current = Math.max(0, restoredStack.length);
        updateHistory(restoredStack);
        setInfoNode(null);
        setSearchCode(target);
        fetchTree(target || undefined);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [fetchTree, updateHistory]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInfoNode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigateToNodeCode = useCallback(
    async (rawCode: string) => {
      const targetCode = rawCode.trim().toUpperCase();
      if (!targetCode) return;

      const currentCode = treeDataRef.current?.userCode?.toUpperCase() || '';
      if (currentCode === targetCode) return;

      const loaded = await fetchTree(targetCode);
      if (!loaded) return;

      const nextStack = currentCode
        ? [...historyRef.current, currentCode]
        : [...historyRef.current];

      updateHistory(nextStack);
      pushedDepthRef.current += 1;

      const url = new URL(window.location.href);
      url.searchParams.set('userCode', targetCode);

      window.history.pushState(
        {
          ...(window.history.state || {}),
          sgmGenealogyRoot: targetCode,
          sgmGenealogyStack: nextStack,
        },
        '',
        url.toString()
      );

      setInfoNode(null);
      setSearchCode(targetCode);
    },
    [fetchTree, updateHistory]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchCode.trim()) {
      navigateToNodeCode(searchCode);
    }
  };

  const handleNodeClick = (node: GenealogyNode) => {
    if (!node?.userCode) return;
    navigateToNodeCode(node.userCode);
  };

  const handleStepBack = () => {
    if (historyRef.current.length > 0) {
      if (pushedDepthRef.current > 0) {
        window.history.back();
        return;
      }
      const prevCode = historyRef.current[historyRef.current.length - 1];
      updateHistory(historyRef.current.slice(0, -1));
      setSearchCode(prevCode);
      fetchTree(prevCode);
      return;
    }

    // No internal genealogy history left: return to the actual previous browser page
    const canGoBackInSameOrigin =
      typeof window !== 'undefined' &&
      window.history.length > 1 &&
      (!document.referrer || document.referrer.startsWith(window.location.origin));

    if (canGoBackInSameOrigin) {
      router.back();
    } else {
      router.push(fallbackBackHref);
    }
  };

  const handleReset = async () => {
    const currentCode = treeDataRef.current?.userCode?.toUpperCase() || '';
    const defaultRoot = defaultRootCodeRef.current.toUpperCase();

    if (defaultRoot && currentCode === defaultRoot) {
      await fetchTree();
      return;
    }

    const loaded = await fetchTree();
    if (!loaded) return;

    const nextStack = currentCode
      ? [...historyRef.current, currentCode]
      : [...historyRef.current];

    updateHistory(nextStack);
    pushedDepthRef.current += 1;
    setSearchCode('');
    setInfoNode(null);

    const url = new URL(window.location.href);
    url.searchParams.delete('userCode');
    url.searchParams.delete('root');

    window.history.pushState(
      {
        ...(window.history.state || {}),
        sgmGenealogyRoot: '',
        sgmGenealogyStack: nextStack,
      },
      '',
      url.toString()
    );
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  // Render an individual compact rounded card matching the reference diagram
  const renderNodeCard = (
    node: GenealogyNode | null,
    positionLabel: 'ROOT' | 'LEFT' | 'RIGHT',
    parentNode?: GenealogyNode | null
  ) => {
    if (!node) {
      if (!showVacantSlots) {
        return <div className="w-[164px] sm:w-[178px] h-[58px]" aria-hidden="true" />;
      }

      const refCode = parentNode?.userCode || treeData?.userCode || 'SGM010001';

      return (
        <div className="w-[164px] sm:w-[178px] h-[58px] rounded-xl border border-dashed border-emerald-300/30 bg-white/[0.04] hover:bg-white/[0.08] transition-colors px-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-black tracking-wider text-emerald-200/70 uppercase">
              {positionLabel} VACANT
            </div>
            <div className="text-[9px] text-emerald-100/45 truncate">
              {mode === 'member' ? 'Open slot' : 'स्थान रिक्त है'}
            </div>
          </div>

          {mode === 'member' ? (
            <Link
              href={`/register?ref=${encodeURIComponent(refCode)}&pos=${positionLabel}`}
              className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#76e08b] hover:bg-[#8cf0a0] text-[#052e16] text-[10px] font-black shadow-xs transition-colors"
              title={`Place new member on ${positionLabel} of ${refCode}`}
            >
              <UserPlus className="w-3 h-3" />
              <span>Add</span>
            </Link>
          ) : (
            <span className="shrink-0 w-6 h-6 rounded-full bg-white/5 text-emerald-200/40 flex items-center justify-center">
              <UserPlus className="w-3 h-3" />
            </span>
          )}
        </div>
      );
    }

    const isActive = node.isActive;
    const isCurrentRoot = positionLabel === 'ROOT';

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          if (!isCurrentRoot) handleNodeClick(node);
        }}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !isCurrentRoot) {
            e.preventDefault();
            handleNodeClick(node);
          }
        }}
        title={
          isCurrentRoot
            ? `${node.userCode} (${node.name})`
            : `Click to view ${node.userCode} downline`
        }
        className={`relative w-[164px] sm:w-[178px] h-[58px] rounded-xl px-2.5 flex items-center justify-between gap-1.5 border transition-all duration-150 select-none ${
          isCurrentRoot ? 'cursor-default ring-2 ring-[#fef08a]/80' : 'cursor-pointer hover:-translate-y-0.5'
        } ${
          isActive
            ? 'bg-gradient-to-b from-[#7fe894] to-[#63d478] hover:from-[#8cf0a0] hover:to-[#70de85] text-[#052e16] border-[#b7f8c4] shadow-[0_8px_20px_rgba(0,0,0,0.35)]'
            : 'bg-gradient-to-b from-[#ef4444] to-[#dc2626] hover:from-[#f87171] hover:to-[#e11d48] text-white border-rose-300/70 shadow-[0_8px_20px_rgba(0,0,0,0.35)]'
        }`}
      >
        {/* Left status indicator + position */}
        <div className="flex flex-col items-start justify-center min-w-0 flex-1 pl-0.5">
          <div className="flex items-center gap-1 mb-0.5">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isActive ? 'bg-[#065f46]' : 'bg-rose-100'
              }`}
            />
            <span
              className={`text-[8px] font-black uppercase tracking-wider leading-none ${
                isActive ? 'text-[#064e3b]/80' : 'text-rose-100/90'
              }`}
            >
              {node.placementPosition || positionLabel}
            </span>
          </div>

          <div
            className={`font-mono font-black text-xs sm:text-[13px] tracking-wide leading-tight truncate w-full ${
              isActive ? 'text-[#042412]' : 'text-white'
            }`}
          >
            {node.userCode}
          </div>

          <div
            className={`text-[10px] font-bold leading-tight truncate w-full ${
              isActive ? 'text-[#064e3b]/85' : 'text-rose-100/90'
            }`}
          >
            {node.name}
          </div>
        </div>

        {/* Dedicated Info Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setInfoNode(node);
          }}
          aria-label={`Info for ${node.userCode}`}
          title="Member Info & Business Details"
          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform hover:scale-110 active:scale-95 cursor-pointer ${
            isActive
              ? 'bg-[#052e16]/15 hover:bg-[#052e16]/25 text-[#042412] border border-[#052e16]/20'
              : 'bg-white/20 hover:bg-white/30 text-white border border-white/30'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  // Recursive subtree renderer up to depth 2 (3 levels: 0, 1, 2)
  const renderBranch = (
    node: GenealogyNode | null,
    positionLabel: 'ROOT' | 'LEFT' | 'RIGHT',
    depth: number,
    parentNode?: GenealogyNode | null
  ): React.ReactNode => {
    const canExpand = Boolean(node) && depth < 2;
    const leftChild = node?.children?.left ?? null;
    const rightChild = node?.children?.right ?? null;

    const showLeftSlot = canExpand && (Boolean(leftChild) || showVacantSlots);
    const showRightSlot = canExpand && (Boolean(rightChild) || showVacantSlots);
    const showChildrenRow = showLeftSlot || showRightSlot;

    return (
      <div className="flex flex-col items-center w-full">
        <div className="flex justify-center">
          {renderNodeCard(node, positionLabel, parentNode)}
        </div>

        {showChildrenRow && (
          <>
            <BranchConnector
              hasLeftNode={Boolean(leftChild)}
              hasRightNode={Boolean(rightChild)}
              showLeftSlot={showLeftSlot}
              showRightSlot={showRightSlot}
            />

            <div className="grid grid-cols-2 w-full items-start">
              <div className="flex justify-center">
                {showLeftSlot ? (
                  renderBranch(leftChild, 'LEFT', depth + 1, node)
                ) : (
                  <div aria-hidden="true" />
                )}
              </div>

              <div className="flex justify-center">
                {showRightSlot ? (
                  renderBranch(rightChild, 'RIGHT', depth + 1, node)
                ) : (
                  <div aria-hidden="true" />
                )}
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  const rootMetrics = treeData ? getNodeMetrics(treeData) : null;
  const infoMetrics = infoNode ? getNodeMetrics(infoNode) : null;

  return (
    <>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-5">
        {/* Header & Search Controls */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white border border-[#e8e3d5] rounded-3xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleStepBack}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0"
              title={history.length > 0 ? 'पिछले पेज पर जाएं (Back)' : 'वापस पिछले पेज पर जाएं'}
              aria-label="Go Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-[#144732] tracking-tight">
                {title}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 sm:flex-initial">
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="Search ID (e.g. SGM0100001)"
                className="bg-[#faf8f4] border border-[#d8d0bf] focus:border-[#144732] rounded-xl px-4 py-2 text-xs font-bold uppercase focus:outline-none w-full sm:w-64"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#144732] text-white text-xs font-bold hover:bg-[#0b2b1e] flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </form>

            {showResetButton && (
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                title="Reset Tree to Root"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Root</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation / History Back Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <button
              type="button"
              onClick={handleStepBack}
              className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#144732] flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{history.length > 0 ? 'Back (पिछला पेज)' : 'Back'}</span>
            </button>

            {treeData && (
              <span className="text-slate-500 font-medium px-2">
                Viewing:{' '}
                <strong className="text-[#144732] font-mono font-black">
                  {treeData.userCode}
                </strong>{' '}
                ({treeData.name})
              </span>
            )}
          </div>

          {/* Legend & Vacant Slot Toggle */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#63d478] border border-emerald-700/30" />
              <span>Active</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-900">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#ef4444]" />
              <span>Inactive</span>
            </span>
            <button
              type="button"
              onClick={() => setShowVacantSlots((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-2xs cursor-pointer transition-colors"
            >
              {showVacantSlots ? (
                <Eye className="w-3.5 h-3.5 text-[#144732]" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{showVacantSlots ? 'Vacant: Shown' : 'Vacant: Hidden'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold text-center">
            {error}
          </div>
        )}

        {/* Quick Current Root Volume Strip */}
        {treeData && rootMetrics && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-[#e8e3d5] rounded-2xl p-4 shadow-xs text-xs">
            <div className="p-2.5 rounded-xl bg-[#faf8f4] border border-[#e8e3d5]">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Left / Right PV</div>
              <div className="font-black text-sm text-[#144732] font-mono mt-0.5">
                {rootMetrics.totalLeft} L : {rootMetrics.totalRight} R
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#faf8f4] border border-[#e8e3d5]">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Matched PV (1:1)</div>
              <div className="font-black text-sm text-blue-700 font-mono mt-0.5">
                {rootMetrics.matchedPV} PV
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#faf8f4] border border-[#e8e3d5]">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Carry Forward PV</div>
              <div className="font-black text-sm text-amber-700 font-mono mt-0.5">
                {rootMetrics.carryLeft} L : {rootMetrics.carryRight} R
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#faf8f4] border border-[#e8e3d5]">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Repurchase BV</div>
              <div className="font-black text-sm text-purple-800 font-mono mt-0.5">
                {treeData.leftBV || 0} L : {treeData.rightBV || 0} R
              </div>
            </div>
          </div>
        )}

        {/* Tree Visual Canvas */}
        {loading ? (
          <div className="bg-[#09272b] border-2 border-[#144732] rounded-3xl p-24 text-center text-white">
            <div className="w-8 h-8 border-3 border-[#76e08b] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <div className="text-xs font-bold text-emerald-100/80">
              Loading Binary Genealogy Nodes...
            </div>
          </div>
        ) : treeData ? (
          <div className="bg-gradient-to-b from-[#0b2f35] via-[#09272b] to-[#071f23] border-2 border-[#144732]/60 rounded-3xl p-5 sm:p-10 shadow-xl overflow-x-auto w-full max-w-full">
            <div className="min-w-[740px] max-w-[960px] mx-auto py-2">
              {renderBranch(treeData, 'ROOT', 0)}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-100/65">
              <span>
                💡 किसी भी मेंबर कार्ड पर क्लिक करके उसकी डाउनलाइन देखें, या <strong className="text-[#76e08b]">ⓘ Info</strong> बटन से पूरा विवरण खोलें।
              </span>
              <span className="font-mono text-emerald-200/70">3-Level Precise Binary View</span>
            </div>
          </div>
        ) : null}
      </main>

      {/* MEMBER INFO MODAL */}
      {infoNode && infoMetrics && (
        <div
          className="fixed inset-0 z-[100000] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="genealogy-info-title"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setInfoNode(null)}
          />

          <div className="relative bg-white rounded-3xl max-w-lg w-full shadow-2xl z-10 overflow-hidden border border-[#e8e3d5] max-h-[90vh] flex flex-col">
            {/* Modal Top Header */}
            <div
              className={`p-5 sm:p-6 text-white flex items-start justify-between gap-4 ${
                infoNode.isActive
                  ? 'bg-gradient-to-r from-[#0b2b1e] via-[#144732] to-[#166534]'
                  : 'bg-gradient-to-r from-[#7f1d1d] via-[#991b1b] to-[#b91c1c]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-white text-[#144732] font-black text-lg flex items-center justify-center shrink-0 shadow">
                  {infoNode.name?.charAt(0).toUpperCase() || 'M'}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      id="genealogy-info-title"
                      className="font-mono font-black text-base text-[#fef08a] tracking-wide"
                    >
                      {infoNode.userCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(infoNode.userCode)}
                      className="p-1 rounded-md bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                      title="Copy Member ID"
                    >
                      {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    </button>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                        infoNode.isActive
                          ? 'bg-[#76e08b] text-[#052e16]'
                          : 'bg-rose-200 text-rose-900'
                      }`}
                    >
                      {infoNode.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-white truncate mt-0.5">
                    {infoNode.name}
                  </div>
                  <div className="text-[11px] text-white/80 font-medium">
                    Rank: {infoNode.rank?.replace(/_/g, ' ') || 'DISTRIBUTOR'}
                    {infoNode.placementPosition ? ` • Position: ${infoNode.placementPosition}` : ''}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInfoNode(null)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
                aria-label="Close Info"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto text-xs">
              {/* Sponsor, Upline & Dates */}
              <div className="grid grid-cols-2 gap-3 bg-[#faf8f4] border border-[#e8e3d5] rounded-2xl p-3.5">
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Users className="w-3 h-3" /> Sponsor ID
                  </div>
                  <div className="font-mono font-black text-[#144732] mt-0.5">
                    {infoNode.sponsorCode || '—'}
                  </div>
                  {infoNode.sponsorName && (
                    <div className="text-[11px] text-slate-500 truncate">{infoNode.sponsorName}</div>
                  )}
                </div>

                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <GitFork className="w-3 h-3" /> Placement Parent
                  </div>
                  <div className="font-mono font-black text-[#144732] mt-0.5">
                    {infoNode.placementParentCode || 'ROOT'}
                  </div>
                  {infoNode.placementParentName && (
                    <div className="text-[11px] text-slate-500 truncate">
                      {infoNode.placementParentName}
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Joining Date
                  </div>
                  <div className="font-bold text-slate-700 mt-0.5">
                    {formatDate(infoNode.createdAt)}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Award className="w-3 h-3" /> Activation Date
                  </div>
                  <div className="font-bold text-slate-700 mt-0.5">
                    {infoNode.isActive ? formatDate(infoNode.activatedAt) : 'Not Activated'}
                  </div>
                </div>
              </div>

              {/* Team Count Strip */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <div className="text-[10px] font-bold text-emerald-700 uppercase">Left Team</div>
                  <div className="text-lg font-black text-emerald-950 font-mono">
                    {infoNode.leftTeamCount ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-center">
                  <div className="text-[10px] font-bold text-blue-700 uppercase">Right Team</div>
                  <div className="text-lg font-black text-blue-950 font-mono">
                    {infoNode.rightTeamCount ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-center">
                  <div className="text-[10px] font-bold text-amber-800 uppercase">Directs</div>
                  <div className="text-lg font-black text-amber-950 font-mono">
                    {infoNode.directTeamCount ?? 0}
                  </div>
                </div>
              </div>

              {/* Business Volumes (PV & BV) */}
              <div className="border border-slate-200 rounded-2xl p-4 space-y-2.5">
                <div className="font-black text-[#144732] flex items-center gap-1.5 text-xs">
                  <Layers className="w-4 h-4 text-[#92580a]" />
                  <span>Business Volume Breakdown (PV &amp; BV)</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-bold text-slate-500">Total Left PV</div>
                    <div className="text-base font-black text-[#144732] font-mono">
                      {infoMetrics.totalLeft} PV
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-bold text-slate-500">Total Right PV</div>
                    <div className="text-base font-black text-[#144732] font-mono">
                      {infoMetrics.totalRight} PV
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                    <div className="text-[10px] font-bold text-amber-800">Carry Forward PV</div>
                    <div className="text-sm font-black text-amber-950 font-mono">
                      {infoMetrics.carryLeft} L : {infoMetrics.carryRight} R
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200">
                    <div className="text-[10px] font-bold text-blue-800">Matched PV (1:1)</div>
                    <div className="text-sm font-black text-blue-950 font-mono">
                      {infoMetrics.matchedPV} PV ({infoNode.rewardPointsRP ?? Math.floor(infoMetrics.matchedPV / 100)} RP)
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-200">
                    <div className="text-[10px] font-bold text-purple-800">Repurchase BV</div>
                    <div className="text-sm font-black text-purple-950 font-mono">
                      {infoNode.leftBV ?? 0} L : {infoNode.rightBV ?? 0} R
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-bold text-slate-500">Direct Business PV</div>
                    <div className="text-sm font-black text-slate-900 font-mono">
                      {infoNode.directBusinessPV ?? 0} PV
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              {infoNode.placementParentCode && (
                <button
                  type="button"
                  onClick={() => navigateToNodeCode(infoNode.placementParentCode!)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  Parent ({infoNode.placementParentCode})
                </button>
              )}

              {treeData?.userCode !== infoNode.userCode && (
                <button
                  type="button"
                  onClick={() => navigateToNodeCode(infoNode.userCode)}
                  className="px-4 py-2 rounded-xl bg-[#144732] hover:bg-[#0b2b1e] text-[#fef08a] text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                >
                  <span>View Subtree</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setInfoNode(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
