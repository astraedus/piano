import { AppListPage, buildAppListMetadata } from "@/components/marketing/AppListPage";
import { APPS_LIKE_YOUSICIAN } from "@/data/appListData";

export const metadata = buildAppListMetadata(APPS_LIKE_YOUSICIAN);

export default function AppsLikeYousicianPage() {
  return <AppListPage data={APPS_LIKE_YOUSICIAN} />;
}
