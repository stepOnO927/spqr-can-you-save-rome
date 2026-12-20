// League couriers carry measured civilian market batches. Food is the older
// faction-level stock, while grain is a separate regional market good.
export const COMMERCIAL_CARGO_GOODS=Object.freeze(['timber','iron','horses','grain','livestock','copper','stone','silk','wool','jade','papyrus']);
export const COMMERCIAL_IMPORT_FOCI=Object.freeze(['auto','food',...COMMERCIAL_CARGO_GOODS]);
