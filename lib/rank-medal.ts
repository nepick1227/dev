/**
 * 1~3위 금·은·동 메달 (줄 없는 원형). 지도 핀(SVG 문자열)과 가게 카드(MedalIcon)가 같은 색을 쓴다.
 * 메달 금속색은 화면 상태색이 아니라 순위 표현에만 쓰므로 globals.css 토큰으로 두지 않는다.
 */
export interface MedalColors {
  light: string;
  dark: string;
  ring: string;
  text: string;
}

export const RANK_MEDAL_COLORS: Record<1 | 2 | 3, MedalColors> = {
  1: { light: "#FFE27A", dark: "#E0A800", ring: "#B88600", text: "#6B4A00" },
  2: { light: "#F1F3F5", dark: "#B5BBC3", ring: "#8C939C", text: "#3F444B" },
  3: { light: "#F4BE8E", dark: "#C27A3E", ring: "#9A5A26", text: "#4F2A0C" },
};

export function getMedalColors(rank: number): MedalColors | null {
  return rank === 1 || rank === 2 || rank === 3 ? RANK_MEDAL_COLORS[rank] : null;
}

/**
 * 지도용 메달 핀 SVG 본문 (32x40 좌표계). 원형 메달 아래 작은 꼬리가 가게 위치를 가리킨다.
 * id는 순위별로 달라야 같은 지도에 여러 개 그려도 그라데이션이 섞이지 않는다.
 */
export function medalPinSvgBody(rank: number, colors: MedalColors) {
  const id = `medal${rank}`;
  return `<defs>
      <radialGradient id="${id}" cx="38%" cy="30%" r="70%">
        <stop offset="0%" stop-color="${colors.light}"/>
        <stop offset="100%" stop-color="${colors.dark}"/>
      </radialGradient>
      <filter id="${id}s">
        <feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#00000055"/>
      </filter>
    </defs>
    <g filter="url(#${id}s)">
      <path d="M12 28L16 39L20 28Z" fill="${colors.ring}"/>
      <circle cx="16" cy="16" r="14" fill="url(#${id})" stroke="${colors.ring}" stroke-width="1.5"/>
    </g>
    <circle cx="16" cy="16" r="10" fill="none" stroke="${colors.ring}" stroke-width="1" opacity="0.55"/>
    <ellipse cx="11" cy="9.5" rx="4" ry="2.5" fill="white" opacity="0.45"/>
    <text x="16" y="20.5" text-anchor="middle" font-size="13" font-weight="800" font-family="sans-serif" fill="${colors.text}">${rank}</text>`;
}
