import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type CoursePriceSnapshot = {
  id: string;
  price: number;
  currency: string;
};

export async function fetchCourseCountryPrice(
  slug: string,
  countryCode: string,
): Promise<CoursePriceSnapshot | null> {
  return unstable_cache(
    async () => {
      const supabase = createPublicClient();

      const { data: course } = await supabase
        .from("courses")
        .select("id, price, currency")
        .eq("slug", slug)
        .single();

      if (!course) return null;

      const countryCodes =
        countryCode === "__OTHER__"
          ? ["__OTHER__"]
          : [countryCode, "__OTHER__"];

      const { data: countryPrices } = await supabase
        .from("course_country_prices")
        .select("country_code, price, currency")
        .eq("course_id", course.id)
        .in("country_code", countryCodes)
        .eq("is_active", true);

      const exactMatch = countryPrices?.find(
        (row) => row.country_code === countryCode,
      );
      const fallbackMatch = countryPrices?.find(
        (row) => row.country_code === "__OTHER__",
      );
      const resolvedPrice = exactMatch ?? fallbackMatch;

      if (resolvedPrice) {
        return {
          ...course,
          price: resolvedPrice.price,
          currency: resolvedPrice.currency,
        };
      }

      return course;
    },
    ["pathway-course-price", slug, countryCode],
    { revalidate: 300 },
  )();
}
