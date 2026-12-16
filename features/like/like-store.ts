"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { openLoginPrompt } from "@/features/auth/login-prompt-events";
import { fetchMyLikedStoreIds, likeStore, unlikeStore } from "./api";

/**
 * 내 하트 상태를 앱 전체가 같이 쓰는 저장소.
 * 같은 가게면 홈·내 픽·네 픽 어디서 눌러도 같은 상태로 보이도록, 내 하트 목록을 한 번만 받아 Set으로 둔다.
 * 로그인 사용자가 바뀌면(로그인·로그아웃) 다시 받는다.
 */

type LikeStatus = "idle" | "loading" | "ready" | "anonymous" | "error";

interface LikeState {
  status: LikeStatus;
  likedIds: ReadonlySet<number>;
  /** 저장 중인 가게 (같은 가게를 연달아 누르면 무시한다) */
  pendingIds: ReadonlySet<number>;
}

export type ToggleLikeResult = "liked" | "unliked" | "login" | "busy" | "error";

const EMPTY_SET: ReadonlySet<number> = new Set();
const SERVER_STATE: LikeState = { status: "idle", likedIds: EMPTY_SET, pendingIds: EMPTY_SET };

let state: LikeState = SERVER_STATE;
let userId: string | null = null;
let loadPromise: Promise<void> | null = null;
let isAuthWatched = false;
const listeners = new Set<() => void>();

function setState(next: Partial<LikeState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function load() {
  setState({ status: "loading" });
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
    if (!user) {
      setState({ status: "anonymous", likedIds: EMPTY_SET });
      return;
    }
    const ids = await fetchMyLikedStoreIds(user.id);
    // 받는 동안 사용자가 바뀌었으면 버린다 (바뀐 사용자로 다시 받는 중)
    if (userId !== user.id) return;
    setState({ status: "ready", likedIds: new Set(ids) });
  } catch {
    setState({ status: "error", likedIds: EMPTY_SET });
  }
}

function startLoad() {
  if (!loadPromise) {
    loadPromise = load().finally(() => {
      loadPromise = null;
    });
  }
  return loadPromise;
}

function watchAuth() {
  if (isAuthWatched) return;
  isAuthWatched = true;
  const supabase = createClient();
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION") return;
    const nextUserId = session?.user?.id ?? null;
    if (nextUserId === userId || state.status === "idle") return;
    // 콜백 안에서 Supabase를 다시 부르면 막힐 수 있어 다음 차례로 미룬다
    setTimeout(() => {
      setState({ status: "idle", likedIds: EMPTY_SET, pendingIds: EMPTY_SET });
      void startLoad();
    }, 0);
  });
}

/** 하트 상태를 처음 쓰는 화면이 부른다. 이미 받았으면 아무것도 하지 않는다 */
export function ensureLikesLoaded() {
  if (typeof window === "undefined") return;
  watchAuth();
  if (state.status === "idle" || state.status === "error") void startLoad();
}

/** 하트를 켜고 끈다. 화면에 먼저 반영하고, 저장에 실패하면 되돌린다. 비로그인이면 로그인 안내를 띄운다 */
export function toggleLike(storeId: number): Promise<ToggleLikeResult> {
  return setLiked(storeId, null);
}

/** 하트를 뗀다 (내 픽 좋아요 목록의 "좋아요 취소"). 이미 떼어져 있으면 그대로 성공 */
export function unlike(storeId: number): Promise<ToggleLikeResult> {
  return setLiked(storeId, false);
}

/** 내 로그인 사용자 id (메모 저장 등 store_likes를 직접 고칠 때). 비로그인·아직 모름은 null */
export async function getLikeUserId() {
  if (state.status !== "ready" && state.status !== "anonymous") {
    ensureLikesLoaded();
    await loadPromise;
  }
  return state.status === "ready" ? userId : null;
}

/** next가 null이면 지금 상태를 뒤집는다 */
async function setLiked(storeId: number, next: boolean | null): Promise<ToggleLikeResult> {
  if (state.status !== "ready" && state.status !== "anonymous") {
    ensureLikesLoaded();
    await loadPromise;
  }
  if (state.status === "anonymous") {
    openLoginPrompt(`${window.location.pathname}${window.location.search}`);
    return "login";
  }
  const currentUserId = userId;
  if (state.status !== "ready" || !currentUserId) return "error";
  if (state.pendingIds.has(storeId)) return "busy";

  const wasLiked = state.likedIds.has(storeId);
  if (next !== null && next === wasLiked) return wasLiked ? "liked" : "unliked";
  const withLike = (ids: ReadonlySet<number>, liked: boolean) => {
    const next = new Set(ids);
    if (liked) next.add(storeId);
    else next.delete(storeId);
    return next;
  };
  const withPending = (pending: boolean) => {
    const next = new Set(state.pendingIds);
    if (pending) next.add(storeId);
    else next.delete(storeId);
    return next;
  };

  setState({ likedIds: withLike(state.likedIds, !wasLiked), pendingIds: withPending(true) });
  try {
    if (wasLiked) await unlikeStore(currentUserId, storeId);
    else await likeStore(currentUserId, storeId);
    return wasLiked ? "unliked" : "liked";
  } catch {
    // 그 사이 로그아웃 등으로 목록이 바뀌었으면 되돌리지 않는다
    if (userId === currentUserId) setState({ likedIds: withLike(state.likedIds, wasLiked) });
    return "error";
  } finally {
    if (userId === currentUserId) setState({ pendingIds: withPending(false) });
  }
}

/** 내가 하트를 누른 가게 id 전체 (내 픽 좋아요 목록의 개수) */
export function useLikedStoreIds() {
  const current = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);

  useEffect(() => {
    ensureLikesLoaded();
  }, []);

  return { likedIds: current.likedIds, isReady: current.status === "ready" };
}

/** 한 가게의 하트 상태. isReady가 false면 아직 내 하트 목록을 받는 중이다 */
export function useLikeState(storeId: number) {
  const current = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);

  useEffect(() => {
    ensureLikesLoaded();
  }, []);

  return {
    isLiked: current.likedIds.has(storeId),
    isPending: current.pendingIds.has(storeId),
    isReady: current.status === "ready" || current.status === "anonymous",
  };
}
