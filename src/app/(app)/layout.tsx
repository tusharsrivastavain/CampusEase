import { getCurrentUser } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";

export default async function MainAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <AppShell
      user={
        user
          ? {
              id: user.id,
              fullName: user.fullName,
              email: user.email,
              roles: user.roles,
              emailVerified: user.emailVerified,
              ownerVerified: user.ownerVerified,
            }
          : null
      }
    >
      {children}
    </AppShell>
  );
}
