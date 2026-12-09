import BoardView from "@/features/board/board-view";

interface BoardPageProps {
  params: Promise<{ slug: string }>;
}

export default async function BoardPage({ params }: BoardPageProps) {
  const { slug } = await params;

  return <BoardView key={slug} slug={slug} />;
}
