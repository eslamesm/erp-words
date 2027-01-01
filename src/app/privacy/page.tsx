import type { Metadata } from "next";
import { LegalScreen } from "@/components/ui/LegalScreen";

export const metadata: Metadata = {
  title: "سياسة الخصوصية — ERP Words",
  description: "سياسة خصوصية تطبيق ERP Words: البيانات اللي بتتحفظ على جهازك، المزامنة الاختيارية، والمساعد الذكي.",
};

export default function PrivacyPage() {
  return <LegalScreen kind="privacy" />;
}
