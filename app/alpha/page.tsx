import { loadAlphaSummary } from "../alpha-data";
import AlphaClient from "./alpha-client";

export const metadata = {
  title: "Guardian Alpha Activation",
  description: "Structured alpha learning dashboard"
};

export default function AlphaPage() {
  const initialSummary = loadAlphaSummary();
  return <AlphaClient initialSummary={initialSummary} />;
}
