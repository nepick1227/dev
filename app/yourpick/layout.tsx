import type { ReactNode } from "react";
import PageContainer from "@/components/layout/PageContainer";
import ResponsiveBoardLayout from "@/features/board/responsive-board-layout";

interface BoardLayoutProps {
  children: ReactNode;
}

export default function BoardLayout({ children }: BoardLayoutProps) {
  return (
    <PageContainer className="board-page">
      <ResponsiveBoardLayout>{children}</ResponsiveBoardLayout>
    </PageContainer>
  );
}
