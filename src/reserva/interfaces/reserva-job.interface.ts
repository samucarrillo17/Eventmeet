/** Datos que encola ReservaService al crear una reserva. */
export interface ProcessReservationJobData {
  reservationId: string;
  userId: string;
  userEmail: string;
  eventId: string;
  seatsCount: number;
}

/** Datos que encola ReservaService al cancelar una reserva. */
export interface ProcessCancellationJobData {
  reservationId: string;
  eventId: string;
  seatsCount: number;
  availableSeats: number;
  eventTitle: string;
}

export type ReservationJobData =
  | ProcessReservationJobData
  | ProcessCancellationJobData;
