"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";
import { pushGtmEvent } from "@/lib/analytics/gtm";
import { useToast } from "@/hooks/use-toast";
import Toast from "@/components/ui/Toast";
import Spinner from "@/components/ui/Spinner";
import Button from "@/components/ui/Button";
import OptionalMark from "@/components/ui/OptionalMark";
import Textarea from "@/components/ui/Textarea";
import { CircleCheckIcon, CircleErrorIcon, NepickLogo } from "@/components/ui/icons";
import { validateNickname } from "@/utils/validation";
import DatePicker from "@/components/ui/DatePicker";
import { getSafeAuthNextPath } from "@/lib/auth-redirect";

// ── 타입 ─────────────────────────────────────────────
type Gender = "male" | "female" | "unknown";
type NicknameStatus = null | "checking" | "ok" | "taken" | "error";

// 소셜 계정 이름을 기본 닉네임으로 사용 (영숫자+한글만, 최대 12자).
// 닉네임 규칙(길이·금칙어 등)에 맞지 않으면 유저+아이디 끝 4자리
function getDefaultNickname(user: User): string {
  const rawName = (user.user_metadata?.full_name as string | undefined) ?? "";
  const cleanName = rawName.replace(/[^가-힣a-zA-Z0-9]/g, "").slice(0, 12);
  return validateNickname(cleanName).isValid ? cleanName : `유저${user.id.slice(-4)}`;
}

// ── 메인: 회원가입 프로필 입력 ───────────────────────
function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const marketingAgree = searchParams.get("marketing") === "1";
  const nextPath = getSafeAuthNextPath(searchParams.get("next"));
  const { toast, showToast } = useToast();

  // 폼 상태
  const [nickname, setNickname] = useState("");
  const [nicknameStatus, setNicknameStatus] = useState<NicknameStatus>(null);
  const [nicknameMessage, setNicknameMessage] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [intro, setIntro] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nicknameTouchedRef = useRef(false);
  // 마지막으로 시작한 확인 요청 번호. 늦게 도착한 이전 응답이 결과를 덮어쓰지 않게 한다
  const checkSeqRef = useRef(0);
  const [checkedNickname, setCheckedNickname] = useState("");

  // 뒤로가기 → 에러 페이지로 강제 이동 (회원가입 중단 방지)
  useEffect(() => {
    window.history.pushState(null, "", window.location.href);
    const handlePopState = () => router.replace("/auth/error");
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [router]);

  // ── 닉네임 실시간 검증 + 중복 확인 ─────────────────
  const checkNickname = useCallback(async (value: string) => {
    const seq = ++checkSeqRef.current;
    const result = validateNickname(value);
    if (!result.isValid) {
      setNicknameStatus("error");
      setNicknameMessage(result.message);
      return;
    }

    setNicknameStatus("checking");
    setNicknameMessage("중복 확인 중");

    const supabase = createClient();
    const { data: isAvailable, error } = await supabase.rpc(
      "is_active_nickname_available",
      { p_nickname: value.trim() }
    );
    if (seq !== checkSeqRef.current) return;

    if (error) {
      setNicknameStatus("error");
      setNicknameMessage("닉네임 확인에 실패했어요. 다시 시도해 주세요.");
    } else if (!isAvailable) {
      setNicknameStatus("taken");
      setNicknameMessage("이미 사용 중인 닉네임이에요");
    } else {
      setCheckedNickname(value);
      setNicknameStatus("ok");
      setNicknameMessage("사용 가능한 닉네임이에요");
    }
  }, []);

  const handleNicknameChange = useCallback(
    (value: string) => {
      if (value.length > 12) return;
      nicknameTouchedRef.current = true;
      setNickname(value);

      // 값이 바뀌면 이전 확인 결과와 대기 중인 확인을 모두 무효로 한다 (확인 전 값으로 가입 방지)
      if (debounceRef.current) clearTimeout(debounceRef.current);
      checkSeqRef.current += 1;
      setCheckedNickname("");

      if (!value) {
        setNicknameStatus(null);
        setNicknameMessage("");
        return;
      }

      setNicknameStatus("checking");
      setNicknameMessage("중복 확인 중");
      debounceRef.current = setTimeout(() => checkNickname(value), 500);
    },
    [checkNickname]
  );

  // 기본 닉네임을 입력칸에 미리 채워 두고 바로 중복 확인 (사용자가 이미 입력했으면 건드리지 않음)
  useEffect(() => {
    let cancelled = false;
    void createClient().auth.getUser().then(({ data: { user } }) => {
      if (cancelled || !user || nicknameTouchedRef.current) return;
      const defaultNickname = getDefaultNickname(user);
      setNickname(defaultNickname);
      void checkNickname(defaultNickname);
    });
    return () => {
      cancelled = true;
    };
  }, [checkNickname]);

  // ── 저장 ────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    if (nicknameStatus !== "ok" || checkedNickname !== nickname || isSaving) return;
    setIsSaving(true);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("로그인 정보를 확인할 수 없어요");

      const { error } = await supabase.from("profiles").upsert({
        id: user.id,
        nickname,
        birth_date: birthDate || null,
        gender: gender ?? "unknown",
        intro: intro || null,
        marketing_agree: marketingAgree,
      });

      if (error) {
        if (error.code === "23505") {
          setNicknameStatus("taken");
          setNicknameMessage("이미 사용 중인 닉네임이에요");
          showToast("이미 사용 중인 닉네임이에요");
          return;
        }
        throw error;
      }

      pushGtmEvent("signup_complete");
      showToast("환영합니다 🎉");
      setTimeout(() => router.push(nextPath), 800);
    } catch (err) {
      console.error("[Signup]", err instanceof Error ? err.message : "unknown error");
      showToast("저장에 실패했어요. 다시 시도해 주세요.");
    } finally {
      setIsSaving(false);
    }
  }, [nickname, nicknameStatus, checkedNickname, birthDate, gender, intro, marketingAgree, isSaving, nextPath, router, showToast]);

  // ── 나중에 입력 ──────────────────────────────────────
  const handleSkip = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error();

      const defaultNickname = getDefaultNickname(user);
      const { error } = await supabase.from("profiles").upsert({
        id: user.id,
        nickname: defaultNickname,
        gender: "unknown",
        marketing_agree: marketingAgree,
      });
      if (error) {
        if (error.code === "23505") {
          showToast("기본 닉네임이 이미 사용 중이에요. 닉네임을 직접 입력해 주세요.");
          return;
        }
        throw error;
      }

      pushGtmEvent("signup_skip");
      showToast("환영합니다 🎉");
      setTimeout(() => router.push(nextPath), 800);
    } catch (err) {
      console.error("[SignupSkip]", err instanceof Error ? err.message : "unknown error");
      showToast("오류가 발생했어요. 다시 시도해 주세요.");
    } finally {
      setIsSaving(false);
    }
  }, [marketingAgree, isSaving, nextPath, router, showToast]);

  // 닉네임 상태별 스타일
  const inputBorderClass =
    nicknameStatus === "ok"
      ? "border-success-border focus:border-success-border"
      : nicknameStatus === "error" || nicknameStatus === "taken"
        ? "border-primary focus:border-primary"
        : "border-border focus:border-primary";

  const msgColorClass =
    nicknameStatus === "ok" ? "text-success-text"
    : nicknameStatus === "checking" ? "text-text-secondary"
    : "text-primary";

  const canSubmit = nicknameStatus === "ok" && checkedNickname === nickname && !isSaving;

  return (
    <div className="page-container auth-form-page">
      <Toast message={toast.message} visible={toast.visible} />

      <div className="hide-scrollbar flex-1 overflow-y-auto">
        <main className="mx-auto w-full max-w-[440px] px-5 pb-10 pt-14 md:px-6 md:pb-[60px]">
        <div className="nepick-fade-in">
          <NepickLogo size={112} />
          <h2 className="mt-5 text-[20px] font-[800] text-text-primary md:mt-[22px] md:text-[22px]">
            프로필을 설정해 주세요
          </h2>
          <p className="mt-[7px] text-[13.5px] leading-relaxed text-text-description md:mt-2 md:text-[14px]">
            나중에 프로필 탭에서 수정할 수 있어요.
          </p>
        </div>

        <div className="nepick-fade-in mt-[26px] [animation-delay:50ms] md:mt-7">
          <label className="mb-[9px] block text-[14.5px] font-bold text-text-primary">
            닉네임 <span className="text-primary">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={nickname}
              onChange={(e) => handleNicknameChange(e.target.value)}
              placeholder="2~12자, 특수문자는 _와 .만 가능"
              className={[
                "h-[52px] w-full rounded-[12px] border-[1.5px] bg-surface px-[15px] pr-12 text-[15px] text-text-primary outline-none transition-colors duration-200 placeholder:text-text-muted",
                inputBorderClass,
              ].join(" ")}
              autoComplete="off"
              maxLength={12}
            />
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
              {nicknameStatus === "checking" && <Spinner size={16} />}
              {nicknameStatus === "ok" && (
                <CircleCheckIcon />
              )}
              {(nicknameStatus === "error" || nicknameStatus === "taken") && (
                <CircleErrorIcon />
              )}
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1">
            <span className={["min-h-[1lh] text-[12.5px] font-semibold", msgColorClass].join(" ")} aria-live="polite">
              {nicknameMessage}
            </span>
            <span className="ml-auto shrink-0 text-[12.5px] font-semibold text-text-description">
              {nickname.length}/12
            </span>
          </div>
        </div>

        <div className="nepick-fade-in mt-[18px] [animation-delay:100ms] md:mt-5">
          <label className="mb-[9px] block text-[14.5px] font-bold text-text-primary">
            생년월일
            <OptionalMark />
          </label>
          <DatePicker
            value={birthDate}
            onChange={setBirthDate}
            max={new Date().toISOString().split("T")[0]}
            placeholder="생년월일 선택"
          />
        </div>

        <div className="nepick-fade-in mt-[18px] [animation-delay:150ms] md:mt-5">
          <label className="mb-[9px] block text-[14.5px] font-bold text-text-primary">
            성별
            <OptionalMark />
          </label>
          <div className="flex gap-2">
            {([
              { value: "male", label: "남성" },
              { value: "female", label: "여성" },
              { value: "unknown", label: "선택 안 함" },
            ] as const).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setGender(opt.value)}
                className={`h-11 flex-1 rounded-[12px] border-[1.5px] text-[13.5px] font-semibold transition-colors md:text-[14px] ${
                  gender === opt.value
                    ? "border-primary-border bg-primary-soft text-primary"
                    : "border-border bg-surface text-text-secondary"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="nepick-fade-in mt-[18px] [animation-delay:200ms] md:mt-5">
          <label className="mb-[9px] block text-[14.5px] font-bold text-text-primary">
            한줄소개
            <OptionalMark />
          </label>
          <Textarea
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            placeholder="자신을 소개해 보세요"
            rows={3}
            maxLength={100}
            currentLength={intro.length}
          />
        </div>

        <div className="nepick-fade-in mt-[26px] [animation-delay:250ms] md:mt-7">
          <Button fullWidth onClick={handleSubmit} disabled={!canSubmit} isLoading={isSaving} className="h-[54px] rounded-[15px] text-[16px]">
            시작하기
          </Button>
          <button type="button" onClick={handleSkip} disabled={isSaving} className="mt-2 flex min-h-11 w-full items-center justify-center text-center text-[14px] text-text-tertiary disabled:opacity-40">
          나중에 입력할게요
          </button>
        </div>
        </main>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupContent />
    </Suspense>
  );
}
