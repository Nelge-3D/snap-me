import type { Metadata } from "next";
import { MotionConfig } from "framer-motion";
import { BottomNav } from "@/components/BottomNav";
import { PreparerSons } from "@/components/Sons";

export const metadata: Metadata = {
  title: "Snap Me - la démo",
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-1 flex-col lg:pl-60">{children}</div>
      <BottomNav />
      <PreparerSons />
    </MotionConfig>
  );
}
