import { loadContinuousDashboard } from "../continuous-data";
import ProjectsClient from "./projects-client";

export const metadata = {
  title: "Guardian Projects",
  description: "Continuous validation projects"
};

export default function ProjectsPage() {
  const data = loadContinuousDashboard();
  return <ProjectsClient initialData={data} />;
}
