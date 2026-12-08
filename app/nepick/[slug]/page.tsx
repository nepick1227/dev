import BoardView from "@/features/nepick/board-view";

interface NepickBoardPageProps {
  params: Promise<{ slug: string }>;
}

export default async function NepickBoardPage({ params }: NepickBoardPageProps) {
  const { slug } = await params;

  return <BoardView key={slug} slug={slug} />;
}
