"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { pushGtmEvent } from "@/lib/analytics/gtm";
import { useToast } from "@/hooks/use-toast";
import Toast from "@/components/ui/Toast";
import MonthFilter from "./MonthFilter";
import RecordCard from "./RecordCard";
import LikedStoreList from "./LikedStoreList";
import { HeartIcon } from "@/components/ui/icons";
import Spinner from "@/components/ui/Spinner";
import FloatingRecordButton from "@/components/ui/FloatingRecordButton";
import { formatYearMonth, formatDateGroupLabel } from "@/utils/format";
import type { RecordWithStore } from "@/types/database";

type ViewMode = "timeline" | "monthly";

interface TimelineProps {
  initialRecords?: RecordWithStore[];
  onCreateRecord?: () => void;
  onEditRecord?: (recordId: number) => void;
  desktopPanel?: boolean;
}

// 날짜 문자열(YYYY-MM-DD) 기준으로 기록 그룹핑, 최신순 정렬
function groupByDate(records: RecordWithStore[]): [string, RecordWithStore[]][] {
  const map: Record<string, RecordWithStore[]> = {};
  for (const r of records) {
    const key = r.visited_at.split("T")[0];
    if (!map[key]) map[key] = [];
    map[key].push(r);
  }
  return Object.entries(map)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, recs]) => [date, recs.sort((a, b) => a.visited_at.localeCompare(b.visited_at))]);
}

/**
 * 내 픽 타임라인 컴포넌트
 * 타임라인(전체) / 월별 뷰 토글, 날짜별 그룹핑
 */
export default function Timeline({
  initialRecords,
  onCreateRecord,
  onEditRecord,
  desktopPanel = false,
}: TimelineProps) {
  const router = useRouter();
  const { toast, showToast } = useToast();

  const [viewMode, setViewMode] = useState<ViewMode>("timeline");
  // 좋아요 목록을 보는 중. 기록 보기(viewMode)는 그대로 두어 돌아오면 보던 방식이 이어진다
  const [showLikes, setShowLikes] = useState(false);
  const chipClass = (isActive: boolean) =>
    `${desktopPanel ? "h-[34px] text-[13px]" : "h-9 text-[14px]"} rounded-full px-[15px] transition-all duration-200 ${
      isActive
        ? "bg-primary font-bold text-white shadow-[0_3px_10px_rgba(211,47,47,0.28)]"
        : desktopPanel
          ? "bg-bg-soft font-semibold text-text-secondary"
          : "border-[1.5px] border-border bg-surface font-semibold text-text-body"
    }`;
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [records, setRecords] = useState<RecordWithStore[]>(initialRecords ?? []);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(!initialRecords);
  // 서버에서 초기 데이터를 받은 경우, 첫 번째 timeline 모드 fetch는 스킵
  const skipInitialFetch = useRef(!!initialRecords);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchRecords = useCallback(async (mode: ViewMode, month: Date) => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("로그인이 필요해요");

      let query = supabase
        .from("records")
        .select("*, stores(*)")
        .eq("user_id", user.id)
        .order("visited_at", { ascending: false });

      if (mode === "monthly") {
        // 월 시작(포함) ~ 다음 달 시작(제외). toISOString()의 UTC 변환으로 말일이
        // 하루 당겨지거나 lte가 말일 시각 기록을 제외하던 문제를 방지한다.
        const startDate = `${formatYearMonth(month)}-01`;
        const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1);
        const endExclusive = `${formatYearMonth(nextMonth)}-01`;
        query = query.gte("visited_at", startDate).lt("visited_at", endExclusive);
      }

      const { data, error } = await query;
      if (error) throw error;
      setRecords((data as RecordWithStore[]) ?? []);
    } catch {
      setRecords([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipInitialFetch.current) {
      skipInitialFetch.current = false;
      return;
    }
    fetchRecords(viewMode, currentMonth);
  }, [viewMode, currentMonth, fetchRecords]);

  useEffect(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (!searchQuery.trim()) return;
    searchDebounceRef.current = setTimeout(() => {
      pushGtmEvent("mypick_search");
    }, 500);
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [searchQuery]);

  const filteredRecords = searchQuery
    ? records.filter((r) => {
        const q = searchQuery.toLowerCase();
        return (
          r.stores.name.toLowerCase().includes(q) ||
          (r.comment && r.comment.toLowerCase().includes(q))
        );
      })
    : records;

  const grouped = groupByDate(filteredRecords);
  const priorityImageIds = new Set(
    filteredRecords
      .filter((record) => Boolean(record.image_url))
      .slice(0, 3)
      .map((record) => record.id)
  );

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-surface">
      <Toast message={toast.message} visible={toast.visible} />

      {/* 상단 헤더 */}
      <div className={`app-content-readable shrink-0 bg-surface px-5 pb-3 pt-3 ${
        desktopPanel
          ? "md:px-[22px] md:pb-3 md:pt-3"
          : "md:mt-2 md:rounded-[18px] md:border md:border-border md:px-6 md:py-5"
      }`}>
        {/* 타임라인 / 월별 세그먼트 토글 ┃ 좋아요 + 추가 버튼.
            좋아요는 기록이 아니라 가게 목록이라 구분선과 하트로 떼어 둔다 (B안) */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowLikes(false);
                setViewMode("timeline");
              }}
              aria-pressed={!showLikes && viewMode === "timeline"}
              className={chipClass(!showLikes && viewMode === "timeline")}
            >
              타임라인
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLikes(false);
                setViewMode("monthly");
              }}
              aria-pressed={!showLikes && viewMode === "monthly"}
              className={chipClass(!showLikes && viewMode === "monthly")}
            >
              월별
            </button>
            <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
            <button
              type="button"
              onClick={() => {
                if (!showLikes) pushGtmEvent("mypick_likes_open");
                setShowLikes(true);
              }}
              aria-pressed={showLikes}
              className={`${chipClass(showLikes)} flex items-center gap-1`}
            >
              <HeartIcon size={14} filled={showLikes} />
              좋아요
            </button>
          </div>
          {!desktopPanel && <button
            onClick={() => {
              pushGtmEvent("record_start_from_mypick");
              if (onCreateRecord) {
                onCreateRecord();
              } else {
                router.push("/record");
              }
            }}
            className="hidden h-8 items-center gap-1.5 rounded-full bg-primary-soft px-[13px] text-[12px] font-bold text-primary md:flex"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M6 1.5V10.5M1.5 6H10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            내 픽 추가
          </button>}
        </div>

        {/* 검색 (기록만. 좋아요 목록에서는 숨긴다) */}
        {!showLikes && <div className={`relative ${desktopPanel ? "mt-2.5" : "mt-3"}`}>
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary"
            width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"
          >
            <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.5" />
            <path d="M11 11L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="맛집 이름, 코멘트 검색"
            className={`h-[42px] w-full rounded-[12px] border-0 pl-10 pr-9 text-[14px] text-text-primary outline-none placeholder:text-text-tertiary md:h-10 md:rounded-[11px] md:text-[13px] ${desktopPanel ? "bg-bg-soft" : "bg-bg"}`}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="7" fill="var(--color-border)" />
                <path d="M5.5 5.5L10.5 10.5M10.5 5.5L5.5 10.5" stroke="var(--color-text-secondary)" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>}

        {/* 월별 모드일 때 월 필터 */}
        {!showLikes && viewMode === "monthly" && (
          <div className={`flex justify-center ${desktopPanel ? "mt-2.5" : "mt-3"}`}>
            <MonthFilter value={currentMonth} onChange={setCurrentMonth} compact={desktopPanel} />
          </div>
        )}
      </div>

      {/* 좋아요 목록 / 기록 목록 */}
      {showLikes ? (
        <div className="hide-scrollbar flex flex-1 flex-col overflow-y-auto">
          <LikedStoreList desktopPanel={desktopPanel} onShowToast={showToast} />
          {/* 모바일은 떠 있는 + 기록 버튼이 마지막 행을 가리지 않도록 여백을 더 둔다 */}
          <div className="h-20 shrink-0 md:h-6" />
        </div>
      ) : isLoading ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner size={28} />
        </div>
      ) : (
        <div className="hide-scrollbar flex-1 overflow-y-auto">
          {filteredRecords.length === 0 ? (
            <div className="nepick-fade-in flex flex-col items-center justify-center gap-3 px-5 py-16">
              {!desktopPanel && <p className="text-[40px]">{searchQuery ? "🔍" : "🗺️"}</p>}
              <div className="text-center">
                <p className="text-[15px] font-bold text-text-body">
                  {searchQuery
                    ? "검색 결과가 없어요"
                    : viewMode === "monthly"
                      ? "이 달의 기록이 없어요"
                      : "아직 내가 픽한 맛집이 없어요"}
                </p>
                <p className="mt-1 text-[13px] text-text-tertiary">
                  {searchQuery
                    ? "다른 키워드로 검색해 보세요"
                    : viewMode === "monthly"
                      ? "다른 달을 선택하거나 새로 픽해 보세요"
                      : "나만의 맛집을 내 픽에 담아 볼까요?"}
                </p>
              </div>
              {!desktopPanel && viewMode === "timeline" && !searchQuery && (
                <button
                  onClick={() => {
                    pushGtmEvent("record_start_from_mypick");
                    if (onCreateRecord) {
                      onCreateRecord();
                    } else {
                      router.push("/record");
                    }
                  }}
                  className="mt-2 h-[52px] rounded-[14px] bg-primary px-7 text-[15px] font-[800] text-white"
                >
                  첫 맛집 픽하기
                </button>
              )}
            </div>
          ) : (
            <>
              {grouped.map(([date, dayRecords]) => (
                <div key={date} className={desktopPanel ? "px-5 pt-3" : "app-content-readable px-5 pt-4 md:px-0 md:pt-5"}>
                  <div className={`mb-3 ${desktopPanel ? "flex items-center gap-2.5" : ""}`}>
                    <span className="text-[14px] font-[800] text-text-body md:text-[13px]">
                      {formatDateGroupLabel(date)}
                    </span>
                    {desktopPanel && <span className="h-px flex-1 bg-divider" />}
                  </div>
                  {dayRecords.map((record, idx) => (
                    <RecordCard
                      key={record.id}
                      record={record}
                      isLast={idx === dayRecords.length - 1}
                      onShowToast={showToast}
                      onDelete={() => fetchRecords(viewMode, currentMonth)}
                      onEdit={onEditRecord}
                      compact={desktopPanel}
                      imagePriority={priorityImageIds.has(record.id)}
                    />
                  ))}
                </div>
              ))}
            </>
          )}
          {/* 모바일은 떠 있는 + 기록 버튼이 마지막 기록을 가리지 않도록 여백을 더 둔다 */}
          <div className="h-20 md:h-6" />
        </div>
      )}
      <div className="fixed bottom-[96px] right-5 z-20 md:hidden">
        <FloatingRecordButton
          onClick={() => {
            pushGtmEvent("record_start_from_mypick");
            if (onCreateRecord) onCreateRecord();
            else router.push("/record");
          }}
        />
      </div>
    </div>
  );
}
