"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useViewer } from "@/lib/auth";
import { useLoad } from "@/lib/useLoad";
import { getComments, getPost } from "@/lib/api";
import { routes } from "@/lib/routes";
import { PostCard } from "@/components/PostCard";
import { Comments } from "@/components/Comments";
import { TopBar } from "@/components/TopBar";
import { ErrorState, Spinner } from "@/components/Gate";

export default function PostPage() {
  const viewer = useViewer();
  const id = useSearchParams().get("id") ?? "";
  const { data, error, loading, reload } = useLoad(() => Promise.all([getPost(id), getComments(id)]), [id]);
  const post = data?.[0];

  return (
    <>
      <TopBar title={post?.kind === "reel" ? "Reels" : "Gönderi"} back={post ? routes.profile(post.username) : routes.home} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : !post ? (
        <ErrorState title="Gönderi bulunamadı" message="Silinmiş olabilir ya da bağlantı bozuk." />
      ) : (
        <>
          <PostCard key={post.id} post={post} priority />
          <Comments key={`c-${post.id}`} postId={post.id} initial={data![1]} viewer={{ username: viewer.username, avatar: viewer.avatar }} />
          <p className="px-4 pb-6 text-center text-[13px] text-muted">
            <Link href={routes.home} className="underline">
              Ana sayfaya dön
            </Link>
          </p>
        </>
      )}
    </>
  );
}
