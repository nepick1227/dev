// ── 색상 ──────────────────────────────────────────────
export const colors = {
  // 브랜드
  primary: "#D32F2F",
  primaryDark: "#B71C1C",
  primarySoft: "#FDECEA",
  primaryBorder: "#F3B4B4",

  // 텍스트
  textPrimary: "#17191C",
  textBody: "#3A3F45",
  textSecondary: "#6E7379",
  textDescription: "#8A9097",
  textTertiary: "#9AA0A6",
  textMuted: "#B4B8BD",

  // UI
  border: "#E6E8EB",
  borderStrong: "#D8DADE",
  divider: "#EEF0F2",
  background: "#F4F5F7",
  backgroundSoft: "#F6F7F9",
  surface: "#FFFFFF",

  // 비활성
  disabledBg: "#EDEEF0",
  disabledText: "#9AA0A6",

  // 성공
  success: "#10B981",
  successText: "#047857",
  successBorder: "#34D399",
  successSoft: "#ECFDF5",

  // 주의 (만료 임박·확인 필요)
  warning: "#FACC15",
  warningText: "#854D0E",
  warningBorder: "#FDE047",
  warningSoft: "#FEFCE8",

  // 안내 (도움말·정보 전달)
  info: "#4F46E5",
  infoText: "#3730A3",
  infoBorder: "#A5B4FC",
  infoSoft: "#EEF2FF",

  // 가게 카테고리 마크 (내 픽 기록 카드)
  categoryFood: "#EA580C",
  categoryFoodSoft: "#FFF1E6",
  categoryCafe: "#8A5A35",
  categoryCafeSoft: "#F6EEE7",

  // 에러
  error: "#B71C1C",
} as const;

// ── 추천도 레이블/이모지 ────────────────────────────────
export const recommendationLabels: Record<RecommendationType, string> = {
  recommend: "추천",
  neutral: "보통",
  not_recommend: "비추천",
};

export const recommendationEmojis: Record<RecommendationType, string> = {
  recommend: "👍",
  neutral: "😐",
  not_recommend: "👎",
};

export const recommendationColors: Record<RecommendationType, string> = {
  recommend: "#D32F2F",
  neutral: "#6E7379",
  not_recommend: "#C77700",
};

export type RecommendationType = "recommend" | "neutral" | "not_recommend";

// ── 카테고리 ───────────────────────────────────────────
export const categoryLabels: Record<StoreCategory, string> = {
  restaurant: "음식점",
  cafe: "카페",
};

export type StoreCategory = "restaurant" | "cafe";

// ── 타이포그래피 ───────────────────────────────────────
export const font = {
  family:
    "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  // 글자 크기는 아래 단계만 쓴다(0.5px 단위 없음). 22px보다 큰 값은 이모지·프로필 이니셜 같은 표시용에만 쓴다(26·28·30·32·34·40px)
  size: {
    "2xs": "0.6875rem", // 11px — 배지(compact), 최소 캡션
    xs: "0.75rem",    // 12px — 캡션, 보조 텍스트
    sm: "0.8125rem",  // 13px — 메타 정보, 보조 본문
    base: "0.875rem", // 14px — 본문
    md: "0.9375rem",  // 15px — 주요 본문, 입력값, 가게 이름
    lg: "1rem",       // 16px — 큰 버튼, 강조 본문
    xl: "1.125rem",   // 18px — 섹션·시트 제목
    "2xl": "1.25rem", // 20px — 제목
    "3xl": "1.375rem",// 22px — 앱바·확인창 제목 (글자 최대)
  },
  // 줄높이 5단계. 기본(normal)은 body에서 상속되므로 따로 적지 않아도 된다
  lineHeight: {
    none: "1",        // 배지·숫자·한 줄 버튼
    snug: "1.375",    // 제목, 두 줄 가게 이름
    normal: "1.5",    // 일반 문구(기본)
    relaxed: "1.625", // 메모·설명 본문
    prose: "1.75",    // 약관 같은 긴 글 전용 (globals.css의 prose 줄높이)
  },
  weight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
  letterSpacing: {
    tight: "-0.3px",
    tighter: "-0.5px",
  },
} as const;

// ── 레이아웃 ───────────────────────────────────────────
export const layout = {
  maxWidth: "430px",
  pagePadding: "24px",
  headerHeight: "56px",
  gnbHeight: "64px",
} as const;

// ── 스페이싱 ───────────────────────────────────────────
export const spacing = {
  xs: "4px",
  s: "8px",
  m: "12px",
  l: "16px",
  xl: "20px",
  xxl: "24px",
  xxxl: "32px",
} as const;

// ── 애니메이션 ─────────────────────────────────────────
export const animation = {
  fast: "150ms ease-out",
  normal: "300ms ease-out",
  slow: "500ms ease-out",
} as const;

// ── 유효성 검사 상수 ───────────────────────────────────
export const validation = {
  nickname: { min: 2, max: 12 },
  intro: { max: 100 },
  comment: { max: 500 },
  imageSize: 5 * 1024 * 1024,
  imageTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
} as const;
