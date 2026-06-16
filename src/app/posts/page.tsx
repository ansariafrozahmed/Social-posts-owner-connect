import Link from 'next/link'
import { cookies } from 'next/headers'
import { getMedia, getProfile, type IgMedia } from '@/lib/instagram'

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

function PostCard({ post }: { post: IgMedia }) {
  // VIDEO posts expose a still in thumbnail_url; images use media_url.
  const img = post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url

  return (
    <a
      href={post.permalink}
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            alt={post.caption?.slice(0, 80) || 'Instagram post'}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            No media
          </div>
        )}
        {post.media_type !== 'IMAGE' ? (
          <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
            {post.media_type === 'VIDEO' ? 'Video' : 'Album'}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="line-clamp-2 text-sm text-slate-700">
          {post.caption || <span className="text-slate-400">No caption</span>}
        </p>
        <div className="mt-auto flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-3">
            <span>♥ {post.like_count ?? '—'}</span>
            <span>💬 {post.comments_count ?? '—'}</span>
          </span>
          <span>{formatDate(post.timestamp)}</span>
        </div>
      </div>
    </a>
  )
}

export default async function PostsPage() {
  const token = (await cookies()).get('ig_token')?.value

  if (!token) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Not connected</h1>
        <p className="mt-2 text-sm text-slate-600">
          Connect your Instagram account to see your posts.
        </p>
        <a
          href="/api/instagram/auth"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-tr from-fuchsia-600 to-pink-500 px-6 py-3 text-sm font-semibold text-white"
        >
          Connect Instagram
        </a>
      </main>
    )
  }

  let profile
  let posts: IgMedia[] = []
  let fetchError: string | null = null

  try {
    ;[profile, posts] = await Promise.all([getProfile(token), getMedia(token)])
  } catch (err) {
    fetchError = err instanceof Error ? err.message : 'Failed to load Instagram data'
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link href="/" className="text-sm font-medium text-slate-500 hover:text-slate-900">
            ← Home
          </Link>
          <a
            href="/api/instagram/disconnect"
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
        ) : (
          <>
            {profile ? (
              <header className="mb-8 flex items-center gap-4">
                {profile.profile_picture_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.profile_picture_url}
                    alt={profile.username}
                    className="h-16 w-16 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-tr from-fuchsia-500 to-pink-500 text-2xl text-white">
                    {profile.username?.[0]?.toUpperCase() || '?'}
                  </div>
                )}
                <div>
                  <h1 className="text-xl font-bold text-slate-900">@{profile.username}</h1>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-slate-500">
                    {profile.account_type ? <span>{profile.account_type}</span> : null}
                    {typeof profile.media_count === 'number' ? (
                      <span>{profile.media_count} posts</span>
                    ) : null}
                    {typeof profile.followers_count === 'number' ? (
                      <span>{profile.followers_count} followers</span>
                    ) : null}
                  </div>
                </div>
              </header>
            ) : null}

            {posts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
                No posts found on this account.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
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
