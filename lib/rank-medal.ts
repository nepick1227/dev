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
 * 네 픽 게시판 지도용 메달 핀 SVG 본문 (32x42 좌표계, 홈 빨간 숫자 핀과 같은 크기·꼬리 위치).
 * 빨간 물방울 핀은 그대로 두고 안쪽 흰 원 자리에 금·은·동 메달을 넣는다. 홈 핀과 같은 지도로 보이게 하려는 모양이다.
 * id는 순위별로 달라야 같은 지도에 여러 개 그려도 그라데이션이 섞이지 않는다.
 */
export function medalPinSvgBody(rank: number, colors: MedalColors) {
  const id = `medal${rank}`;
  return `<defs>
      <radialGradient id="${id}p" cx="40%" cy="30%" r="65%">
        <stop offset="0%" stop-color="#F08080"/>
        <stop offset="100%" stop-color="#B71C1C"/>
      </radialGradient>
      <radialGradient id="${id}" cx="38%" cy="30%" r="70%">
        <stop offset="0%" stop-color="${colors.light}"/>
        <stop offset="100%" stop-color="${colors.dark}"/>
      </radialGradient>
      <filter id="${id}s">
        <feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#00000055"/>
      </filter>
    </defs>
    <path d="M16 2C9.4 2 4 7.4 4 14C4 23 16 40 16 40C16 40 28 23 28 14C28 7.4 22.6 2 16 2Z" fill="url(#${id}p)" filter="url(#${id}s)"/>
    <ellipse cx="11.5" cy="8.5" rx="3.5" ry="2.5" fill="white" opacity="0.25"/>
    <circle cx="16" cy="14" r="9" fill="url(#${id})" stroke="${colors.ring}" stroke-width="1.2"/>
    <circle cx="16" cy="14" r="6.3" fill="none" stroke="${colors.ring}" stroke-width="0.7" opacity="0.55"/>
    <ellipse cx="13" cy="10.3" rx="2.6" ry="1.5" fill="white" opacity="0.5"/>
    <text x="16" y="17.8" text-anchor="middle" font-size="10.5" font-weight="800" font-family="sans-serif" fill="${colors.text}">${rank}</text>`;
}
