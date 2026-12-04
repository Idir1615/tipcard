import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rafraîchit la session Supabase et protège l'espace commerçant.
// Ne tourne PAS sur /n/ et /q/ (matcher) : la redirection des cartes reste instantanée.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  if (!user && path.startsWith("/tableau-de-bord")) {
    // Activation d'une carte neuve : on garde la destination pour y revenir après la connexion.
    const login = new URL("/connexion", request.url);
    const activate = request.nextUrl.searchParams.get("activer");
    if (path === "/tableau-de-bord/cartes" && activate && /^[A-Za-z0-9]{10}$/.test(activate)) {
      login.searchParams.set("suite", `/tableau-de-bord/cartes?activer=${activate}`);
    }
    return NextResponse.redirect(login);
  }
  // Espace admin : vraie 404 (rien n'est affiché) si l'utilisateur n'est pas admin.
  // 2e verrou dans chaque page et action /admin (lib/admin.ts).
  if (path.startsWith("/admin")) {
    const isAdmin = user ? (await supabase.rpc("is_platform_admin")).data === true : false;
    if (!isAdmin) return NextResponse.rewrite(new URL("/page-introuvable", request.url), { status: 404 });
  }

  if (user && (path === "/connexion" || path === "/inscription")) {
    return NextResponse.redirect(new URL("/tableau-de-bord", request.url));
  }

  return response;
}

export const config = {
  // /admin : rôle vérifié ici (404) puis à nouveau dans lib/admin.ts.
  matcher: ["/tableau-de-bord/:path*", "/admin/:path*", "/connexion", "/inscription"],
};
