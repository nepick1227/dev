import type { ReactNode } from "react";
import PageContainer from "@/components/layout/PageContainer";
import ResponsiveNepickLayout from "@/features/nepick/responsive-nepick-layout";

export default function NepickLayout({ children }: { children: ReactNode }) {
  return (
    <PageContainer className="nepick-page">
      <ResponsiveNepickLayout>{children}</ResponsiveNepickLayout>
    </PageContainer>
  );
}
