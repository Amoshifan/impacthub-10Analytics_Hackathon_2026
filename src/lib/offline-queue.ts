import { get, set, del, keys } from 'idb-keyval';
import { supabase } from './supabase';

export interface OfflineReportPayload {
  id: string;
  sdg_code: string;
  title: string;
  description: string;
  category: string;
  state: string;
  lga: string;
  latitude: number;
  longitude: number;
  reporter_alias: string;
  photoBlob?: Blob; // Stored safely in IndexedDB!
  createdAt: string;
}

const QUEUE_PREFIX = 'impacthub_offline_report_';

/**
 * 1. Save a report locally when offline (or if network fails)
 */
export async function queueReportOffline(payload: Omit<OfflineReportPayload, 'id' | 'createdAt'>): Promise<string> {
  const id = `${QUEUE_PREFIX}${Date.now()}`;
  const record: OfflineReportPayload = {
    ...payload,
    id,
    createdAt: new Date().toISOString(),
  };

  await set(id, record);
  return id;
}

/**
 * 2. Get count of pending offline reports (for OfflineBanner.tsx badge)
 */
export async function getPendingReportsCount(): Promise<number> {
  const allKeys = await keys();
  return allKeys.filter((k) => String(k).startsWith(QUEUE_PREFIX)).length;
}

/**
 * 3. Sync all queued reports to Supabase Storage + Database
 */
export async function syncOfflineReports(): Promise<{ synced: number; failed: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { synced: 0, failed: 0 };
  }

  const allKeys = await keys();
  const reportKeys = allKeys.filter((k) => String(k).startsWith(QUEUE_PREFIX));

  let synced = 0;
  let failed = 0;

  for (const key of reportKeys) {
    const item = await get<OfflineReportPayload>(key);
    if (!item) continue;

    try {
      let image_url: string | null = null;

      // Upload camera photo to Supabase 'report-images' bucket if attached
      if (item.photoBlob) {
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from('report-images')
          .upload(fileName, item.photoBlob, { contentType: item.photoBlob.type || 'image/jpeg' });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('report-images')
          .getPublicUrl(fileName);

        image_url = publicUrlData.publicUrl;
      }

      // Insert report record into Supabase Postgres
      const { error: insertError } = await supabase.from('reports').insert({
        sdg_code: item.sdg_code,
        title: item.title,
        description: item.description,
        category: item.category,
        state: item.state,
        lga: item.lga,
        latitude: item.latitude,
        longitude: item.longitude,
        reporter_alias: item.reporter_alias || 'Community Member',
        image_url,
      });

      if (insertError) throw insertError;

      // Remove from IndexedDB once confirmed synced
      await del(key);
      synced++;
    } catch (err) {
      console.error(`Failed to sync offline report ${String(key)}:`, err);
      failed++;
    }
  }

  return { synced, failed };
}

/**
 * 4. Call this once in layout.tsx / OfflineBanner.tsx to auto-sync when connection returns
 */
export function registerAutoSync(onSyncComplete?: (result: { synced: number; failed: number }) => void) {
  if (typeof window === 'undefined') return;

  const handleOnline = async () => {
    const result = await syncOfflineReports();
    if (result.synced > 0 && onSyncComplete) {
      onSyncComplete(result);
    }
  };

  window.addEventListener('online', handleOnline);
  // Also attempt an immediate sync on mount in case user reopened app while online
  handleOnline();

  return () => window.removeEventListener('online', handleOnline);
}
