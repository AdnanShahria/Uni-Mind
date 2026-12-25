// Pages API router (cleaned — only active route modules)
import { handleAdminPanelRoute } from "./api/admin/AdminPanel";
import { handleDashboardPageRoute } from "./api/dashboard/DashboardPage";

export const handleAllPagesRoutes = async (
  url: URL,
  request: Request,
  db: any,
  env?: any
): Promise<Response | null> => {
  let res: Response | null = null;

  res = await handleAdminPanelRoute(url, request, db, env);
  if (res) return res;

  res = await handleDashboardPageRoute(url, request, db, env);
  if (res) return res;

  return null;
};
