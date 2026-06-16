import { db } from "@workspace/db";
import { activityLogTable } from "@workspace/db";

export async function addActivityLog(type: string, description: string): Promise<void> {
  await db.insert(activityLogTable).values({ type, description });
}
