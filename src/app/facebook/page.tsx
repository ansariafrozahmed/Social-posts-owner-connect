import Link from 'next/link'
import { cookies } from 'next/headers'
import { getPages, getPagePosts, type FbPost, type FbPage } from '@/lib/facebook'

export const dynamic = 'force-dynamic'

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

function PostCard({ post }: { post: FbPost }) {
  return (
    <a
      href={post.permalink_url || '#'}
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      {post.full_picture ? (
        <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.full_picture}
            alt={post.message?.slice(0, 80) || 'Facebook post'}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="line-clamp-4 text-sm text-slate-700">
          {post.message || post.story || (
            <span className="text-slate-400">No text</span>
          )}
        </p>
        <div className="mt-auto flex items-center justify-between pt-1 text-xs text-slate-500">
          <span className="flex items-center gap-3">
            <span>👍 {post.like_count ?? '—'}</span>
            <span>💬 {post.comment_count ?? '—'}</span>
          </span>
          <span>{formatDate(post.created_time)}</span>
        </div>
      </div>
    </a>
  )
}

export default async function FacebookPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const token = (await cookies()).get('fb_token')?.value
  const { page: selectedParam } = await searchParams

  if (!token) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Not connected</h1>
        <p className="mt-2 text-sm text-slate-600">
          Connect a Facebook Page to see its posts.
        </p>
        <a
          href="/api/facebook/auth"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#1877F2] px-6 py-3 text-sm font-semibold text-white"
        >
          Connect Facebook
        </a>
      </main>
    )
  }

  let pages: FbPage[] = []
  let posts: FbPost[] = []
  let selected: FbPage | undefined
  let fetchError: string | null = null

  try {
    pages = await getPages(token)
    if (pages.length > 0) {
      selected = pages.find((p) => p.id === selectedParam) || pages[0]
      posts = await getPagePosts(selected.id, selected.access_token)
    }
  } catch (err) {
    fetchError = err instanceof Error ? err.message : 'Failed to load Facebook data'
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link href="/" className="text-sm font-medium text-slate-500 hover:text-slate-900">
            ← Home
          </Link>
          <a
            href="/api/facebook/disconnect"
            className="text-sm font-medium text-slate-500 hover:text-slate-900"
          >
            Disconnect
          </a>
        </div>

        {fetchError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
            <div className="font-semibold">Couldn&apos;t load posts</div>
            <div className="mt-1 break-words">{fetchError}</div>
          </div>
        ) : pages.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
            No Facebook Pages found on this account. You manage posts through a Page,
            not a personal profile.
          </div>
        ) : (
          <>
            {/* Page picker */}
            <div className="mb-8 flex flex-wrap items-center gap-2">
              {pages.map((p) => {
                const isActive = selected?.id === p.id
                return (
                  <Link
                    key={p.id}
                    href={`/facebook?page=${p.id}`}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border-[#1877F2] bg-[#1877F2] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {p.picture_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.picture_url} alt={p.name} className="h-5 w-5 rounded-full object-cover" />
                    ) : null}
                    {p.name}
                  </Link>
                )
              })}
            </div>

            {posts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
                No posts found on this Page.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
