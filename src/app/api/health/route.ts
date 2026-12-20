import { ENGINE_VERSION } from '@/lib/constants';
import { getPersistenceInfo } from '@/lib/persistence';
import { jsonOk } from '@/lib/api-utils';

export async function GET() {
  const persistence = getPersistenceInfo();
  return jsonOk({
    status: 'ok',
    service: 'ContradictIQ AI',
    engineVersion: ENGINE_VERSION,
    persistence,
    timestamp: new Date().toISOString(),
  });
}
