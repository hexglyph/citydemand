// components/AuthWrapper.tsx
"use client";

import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { ReactNode } from "react";

interface AuthWrapperProps {
    children: ReactNode;
    requireAdmin?: boolean;
    requirePublicAdminRole?: boolean;
}

export default function AuthWrapper({
    children,
    requireAdmin = false,
    requirePublicAdminRole = false,
}: AuthWrapperProps) {
    const { data: session, status } = useSession();

    if (status === "loading") {
        return <div>Carregando...</div>;
    }

    if (!session) {
        redirect("/");
        return null;
    }

    if (requireAdmin && session.user?.role !== "admin") {
        redirect("/");
        return null;
    }

    if (requirePublicAdminRole && !session.user?.publicAdminRole) {
        redirect("/");
        return null;
    }

    return <>{children}</>;
}