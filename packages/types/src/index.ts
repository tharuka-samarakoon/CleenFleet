export type Waste = 'wet' | 'recycle' | 'general'
export type Role = 'resident' | 'driver' | 'admin'
export type PickupStatus = 'collected' | 'skipped' | 'blocked'
export type ComplaintType = 'missed' | 'overflow' | 'dumping' | 'other'
export type ComplaintStatus = 'open' | 'assigned' | 'resolved' | 'closed'
export type Incident = 'traffic' | 'roadblock' | 'breakdown' | 'weather' | 'emergency' | 'other'

export interface Point { lat: number; lng: number }
export interface Profile { id: string; role: Role; full_name: string; phone: string | null; council_id: string | null; title: StaffTitle | null; email: string | null; avatar_path: string | null; alerts: Record<string, boolean>; created_at: string }
export type StaffTitle = 'admin' | 'supervisor' | 'dispatcher' | 'viewer'
export interface Council { id: string; name: string; kind: string; district: string; phone: string | null; email: string | null; address: string | null; hours: string | null; depot: string | null; station: string | null; near_m: number; stale_min: number; sla_hours: number; rules: Record<string, boolean> }
export interface Crew { id: string; council_id: string; route_id: string | null; code: string; full_name: string }
export interface Handover { id: string; code: string; council_id: string; route_id: string; trip_id: string | null; from_driver: string; to_driver: string | null; reason: string; status: 'waiting' | 'approved' | 'rejected'; decided_by: string | null; decided_at: string | null; created_at: string }
export interface DriverCheck { id: string; driver_id: string; day: string; method: 'password' | 'fingerprint'; photo_path: string | null; status: 'waiting' | 'passed' | 'failed'; decided_by: string | null; created_at: string }
export interface Driver { id: string; council_id: string; code: string; active: boolean; licence: string; licence_until: string | null; since: string; on_leave: boolean }
export interface Truck { id: string; council_id: string; code: string; plate: string; model: string; status: 'ready' | 'repair'; gps_unit: string | null; last_service: string | null; next_service: string | null }
export interface Route { id: string; council_id: string; code: string; area: string; ward: string; zone: string; driver_id: string | null; truck_id: string | null }
export interface Stop extends Point { id: string; route_id: string; seq: number; name: string }
export interface Slot { id: string; route_id: string; dow: number; waste: Waste; start_time: string; end_time: string }
export interface Trip { id: string; route_id: string; driver_id: string; truck_id: string | null; trip_date: string; status: 'active' | 'completed'; started_at: string; ended_at: string | null; delay_until: string | null; delay_reason: Incident | null; incidents: number; waste: Waste | null; crew: string[]; checks: Record<string, boolean>; truck_photo: string | null; weight_t: number | null; ticket: string | null; receipt_path: string | null; dropped_at: string | null; dropoff_status: 'none' | 'waiting' | 'checked' | 'mismatch' }
export interface TruckLocation extends Point { trip_id: string; route_id: string; recorded_at: string; battery: number | null; accuracy: number | null }
export interface PickupLog { id: string; trip_id: string; stop_id: string; route_id: string; status: PickupStatus; note: string | null; photo_path: string | null; logged_at: string }
export interface Complaint {
  id: string; code: string; resident_id: string; council_id: string; route_id: string | null; type: ComplaintType; other: string | null; waste: Waste | null
  note: string | null; photo_path: string | null; more_photos: string[]; pickup_date: string | null; pickup_stop_id: string | null; address: string; lat: number | null; lng: number | null; status: ComplaintStatus; assigned_route: string | null
  reply: string | null; handled_by: string | null; resolved_by: string | null; crew_truck: string | null; crew_driver: string | null; crew_note: string | null; slot_start: string | null; slot_end: string | null; need_proof: boolean; proof_path: string | null; stars: number | null; tags: string[]; confirmed: boolean | null; created_at: string; due_at: string; assigned_at: string | null; resolved_at: string | null
}
export interface Notice { id: string; kind: string; data: Record<string, any>; read_at: string | null; created_at: string }
export interface Announcement { id: string; council_id: string; route_id: string | null; title: string; body: string; created_at: string }

export type HomeState = 'none' | 'scheduled' | 'onway' | 'near' | PickupStatus | 'missed'
/** The answer of the resident_home() database function. */
export interface ResidentHome {
  needs_home: boolean; state: HomeState; eta: string | null; stale: boolean; seen_at: string | null; stops_before: number | null; metres: number | null
  delay: { until: string; reason: Incident } | null
  today: { waste: Waste; start_time: string; end_time: string } | null
  trip_id: string | null
  truck: { lat: number | null; lng: number | null; code: string | null; plate: string | null; model: string | null; driver: string | null; photo: string | null; waste: Waste | null } | null
  started_at: string | null; collected_at: string | null; sighting: { at: string; street: string | null } | null; member_no: number; near_m: number
  council: { name: string; district: string; phone: string | null; email: string | null; hours: string | null; sla_hours: number }
  route: { id: string; code: string; area: string; ward: string; zone: string }; stop: { id: string; name: string; seq: number }
  home: { address: string; lat: number; lng: number }
}
