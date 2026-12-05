import type { Metadata } from "next";
import { AdminLoginClient } from "@/components/AdminLoginClient";

export const metadata: Metadata = {
  title: "Admin Login",
  description:
    "Private administrator login for Meet Mayank Gangwar appointment management.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function AdminLoginPage() {
  return <AdminLoginClient />;
}
