import { SaveStatus as Status } from '../../../shared/ui/SaveStatus';
import { mapsStatus, subscribeMaps } from '../store/maps';

/** Trạng thái lưu của Free mindmap, đặt bên phải thanh trạng thái. */
export function SaveStatus() {
  return <Status read={mapsStatus} subscribe={subscribeMaps} />;
}
