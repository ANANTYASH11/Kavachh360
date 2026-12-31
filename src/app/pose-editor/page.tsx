import { notFound } from "next/navigation";
import { PoseEditorClient } from "@/components/PoseEditorClient";

export default function PoseEditorPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <PoseEditorClient />;
}
