import Link from 'next/link'
import { cookies } from 'next/headers'

export default async function Home({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const store = await cookies()
  const igConnected = Boolean(store.get('ig_token')?.value)
  const fbConnected = Boolean(store.get('fb_token')?.value)

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Social posts — owner connect
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
          Official, free Meta flows. Connect your own accounts and pull your latest
          posts. Instagram requires a <span className="font-semibold">Business/Creator</span>{' '}
          account; Facebook reads posts from a <span className="font-semibold">Page</span> you
          manage (not a personal profile).
        </p>

        {error ? (
          <div className="mt-6 w-full max-w-md rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        <div className="mt-10 grid w-full gap-5 sm:grid-cols-2">
          {/* Instagram */}
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-fuchsia-500 via-pink-500 to-amber-400 text-2xl">
              📸
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Instagram</h2>
              <p className="mt-1 text-xs text-slate-500">Your own Business/Creator posts</p>
            </div>
            <a
              href="/api/instagram/auth"
              className="w-full rounded-xl bg-gradient-to-tr from-fuchsia-600 to-pink-500 px-5 py-2.5 text-sm font-semibold text-white"
            >
              {igConnected ? 'Reconnect Instagram' : 'Connect Instagram'}
            </a>
            {igConnected ? (
              <div className="flex items-center gap-3 text-sm">
                <Link href="/posts" className="font-medium text-slate-700 hover:text-slate-900">
                  View posts
                </Link>
                <span className="text-slate-300">·</span>
                <a
                  href="/api/instagram/disconnect"
                  className="font-medium text-slate-400 hover:text-slate-700"
                >
                  Disconnect
                </a>
              </div>
            ) : null}
          </div>

          {/* Facebook */}
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1877F2] text-2xl text-white">
              f
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Facebook</h2>
              <p className="mt-1 text-xs text-slate-500">Posts from a Page you manage</p>
            </div>
            <a
              href="/api/facebook/auth"
              className="w-full rounded-xl bg-[#1877F2] px-5 py-2.5 text-sm font-semibold text-white"
            >
              {fbConnected ? 'Reconnect Facebook' : 'Connect Facebook'}
            </a>
            {fbConnected ? (
              <div className="flex items-center gap-3 text-sm">
                <Link href="/facebook" className="font-medium text-slate-700 hover:text-slate-900">
                  View posts
                </Link>
                <span className="text-slate-300">·</span>
                <a
                  href="/api/facebook/disconnect"
                  className="font-medium text-slate-400 hover:text-slate-700"
                >
                  Disconnect
                </a>
              </div>
            ) : null}
          </div>
        </div>

        <p className="mt-10 max-w-md text-xs leading-relaxed text-slate-400">
          Prototype for woneview. Requires a Meta app with the Instagram and Facebook
          Login products configured. See README.md for setup.
        </p>
      </div>
    </main>
  )
}
