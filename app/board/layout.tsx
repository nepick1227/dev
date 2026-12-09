import type { ReactNode } from "react";
import PageContainer from "@/components/layout/PageContainer";
import ResponsiveNepickLayout from "@/features/nepick/responsive-nepick-layout";

interface NepickLayoutProps {
  children: ReactNode;
}

export default function NepickLayout({ children }: NepickLayoutProps) {
  return (
    <PageContainer className="nepick-page">
      <ResponsiveNepickLayout>{children}</ResponsiveNepickLayout>
    </PageContainer>
  );
}
