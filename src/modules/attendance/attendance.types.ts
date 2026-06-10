export enum AttendanceStatus {
  PENDING = 'PENDING',
  CHECKED_IN = 'CHECKED_IN',
  HOST_CONFIRMED = 'HOST_CONFIRMED',
  ABSENT = 'ABSENT',
}

export enum CheckInMethod {
  GPS = 'GPS',
  HOST_OVERRIDE = 'HOST_OVERRIDE',
}

export interface Attendance {
  id: string;
  activity_id: string;
  user_id: string;
  status: AttendanceStatus;
  check_in_method: CheckInMethod | null;
  latitude: number | null;
  longitude: number | null;
  distance_from_venue: number | null;
  host_verified: boolean;
  host_override_reason: string | null;
  verified_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export const ATTENDANCE_CONFIG = {
  GPS_THRESHOLD_METERS: 100,
};
