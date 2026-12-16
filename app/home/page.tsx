"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import PageContainer from "@/components/layout/PageContainer";
import BottomNav from "@/components/layout/BottomNav";
import MapView from "@/features/home/MapView";
import { useToast } from "@/hooks/use-toast";
import Toast from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import MonthlyMenuEvent from "@/features/monthly-menu/MonthlyMenuEvent";

function WelcomeToast() {
  const searchParams = useSearchParams();
  const { toast, showToast } = useToast();

  useEffect(() => {
    if (searchParams.get("welcome") === "1") {
      showToast("환영합니다 🎉");
      const url = new URL(window.location.href);
      url.searchParams.delete("welcome");
      window.history.replaceState({}, "", url.toString());
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <Toast message={toast.message} visible={toast.visible} />;
}

function ProfileCompletionGuard() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("nickname")
        .eq("id", user.id)
        .maybeSingle();
      // 가입 미완료(닉네임 없음) → 로그아웃 대신 약관/가입 단계로 복구
      if (!profile?.nickname) router.replace("/auth/terms");
    });
  }, [router]);

  return null;
}

function HomeViewportHeightSync() {
  useEffect(() => {
    let frame = 0;
    const viewport = window.visualViewport;
    const updateHeight = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        // 반올림하면 실제 화면보다 1px 커져 스크롤바가 생겼다 사라지기를 반복할 수 있다. 그래서 내림한다
        const height = Math.floor(viewport?.height ?? window.innerHeight);
        document.documentElement.style.setProperty("--home-viewport-height", `${height}px`);
      });
    };

    updateHeight();
    window.addEventListener("resize", updateHeight);
    window.addEventListener("orientationchange", updateHeight);
    viewport?.addEventListener("resize", updateHeight);
    viewport?.addEventListener("scroll", updateHeight);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateHeight);
      window.removeEventListener("orientationchange", updateHeight);
      viewport?.removeEventListener("resize", updateHeight);
      viewport?.removeEventListener("scroll", updateHeight);
      document.documentElement.style.removeProperty("--home-viewport-height");
    };
  }, []);

  return null;
}

export default function HomePage() {
  return (
    <PageContainer className="home-page-container">
      <HomeViewportHeightSync />
      <Suspense>
        <WelcomeToast />
      </Suspense>
      <ProfileCompletionGuard />
      <MonthlyMenuEvent autoOpen />
      <div className="flex flex-1 flex-col overflow-hidden">
        <MapView />
      </div>
      <BottomNav />
    </PageContainer>
  );
}
