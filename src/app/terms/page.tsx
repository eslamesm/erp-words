import type { Metadata } from "next";
import { LegalScreen } from "@/components/ui/LegalScreen";

export const metadata: Metadata = {
  title: "شروط الاستخدام — ERP Words",
  description: "شروط استخدام تطبيق ERP Words: الاستخدام التعليمي، الحساب، المحتوى، والمساعد الذكي.",
};

export default function TermsPage() {
  return <LegalScreen kind="terms" />;
}
