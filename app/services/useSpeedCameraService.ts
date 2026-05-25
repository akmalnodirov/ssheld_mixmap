import { useApi } from '../composables/useApi';
import { ApiUrls } from '../api/ApiUrls';

export interface SpeedCameraResponse {
    id: number;
    latitude: number;
    longitude: number;
    operator: string | null;
    direction: number | null;
    tags: string | null;
}

export interface BoundingBoxQuery {
    minLat: number;
    minLng: number;
    maxLat: number;
    maxLng: number;
    limit?: number;
}

export function useSpeedCameraService() {
    const { get } = useApi();

    /**
     * GET /api/speedcameras?minLat=&minLng=&maxLat=&maxLng=&limit=
     * Get speed cameras within a bounding box.
     */
    async function getByBoundingBox(query: BoundingBoxQuery): Promise<SpeedCameraResponse[]> {
        const params = new URLSearchParams({
            minLat: query.minLat.toString(),
            minLng: query.minLng.toString(),
            maxLat: query.maxLat.toString(),
            maxLng: query.maxLng.toString(),
            limit: (query.limit ?? 5000).toString(),
        });

        return get<SpeedCameraResponse[]>(`${ApiUrls.SPEED_CAMERA_URL}?${params}`);
    }

    return {
        getByBoundingBox,
    };
}
