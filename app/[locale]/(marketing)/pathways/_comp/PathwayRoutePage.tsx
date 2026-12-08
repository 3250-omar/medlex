import { fetchCourseCountryPrice } from "@/lib/courses/pricing";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import PathwayDetailPage from "./PathwayDetailPage";
import {
  type PathwayContent,
  type PathwayKey,
  type PathwayLabels,
} from "./pathwayContent";

type PathwayRoutePageProps = {
  locale: string;
  pathway: PathwayKey;
};

export default async function PathwayRoutePage({
  locale,
  pathway,
}: PathwayRoutePageProps) {
  const t = await getTranslations({ locale, namespace: "pathwayPages" });

  const headersList = await headers();
  const countryCode = (
    headersList.get("x-user-country") ||
    headersList.get("x-vercel-ip-country") ||
    headersList.get("cf-ipcountry") ||
    "EG"
  ).toUpperCase();

  const course = await fetchCourseCountryPrice(pathway, countryCode);

  return (
    <PathwayDetailPage
      locale={locale}
      pathway={pathway}
      content={t.raw(pathway) as PathwayContent}
      labels={t.raw("labels") as PathwayLabels}
      courseData={course || null}
    />
  );
}
