import { getPublicHomeData } from "@/lib/public-data";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getPublicHomeData();

  return (
    <HomeClient
      goals={data.goals}
      committees={data.committees}
      news={data.news}
      issues={data.issues}
      photos={data.photos}
      events={data.events}
      upcomingEvents={data.upcomingEvents}
      featuredProjects={data.featuredProjects}
      facultySpotlight={data.facultySpotlight}
      teamPreview={data.teamPreview}
    />
  );
}
