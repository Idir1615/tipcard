import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";

// Tous les comptes inscrits (API d'administration Supabase, clé secrète). Paginé par 1 000.
export async function listAllUsers(db: SupabaseClient): Promise<User[]> {
  const users: User[] = [];
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) break;
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return users;
}

export async function findUserByEmail(db: SupabaseClient, email: string): Promise<User | undefined> {
  const target = email.trim().toLowerCase();
  return (await listAllUsers(db)).find((u) => u.email?.toLowerCase() === target);
}
