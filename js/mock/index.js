// Mockup kecil yang disisipkan di halaman BRD (penampung .mock-slot). Alur lengkap ada di halaman Preview.
import { mountSppdForm } from "./sppd-form.js";
import { mountAbsen } from "./absen.js";
import { mountSetuju } from "./setuju.js";
import { mountKlaim } from "./klaim.js";
import { mountRemun } from "./remun.js";
import { mountPelatihan } from "./pelatihan.js";

export const MOCKS = [
  { k: "remun", fn: mountRemun },
  { k: "sppd-form", fn: mountSppdForm },
  { k: "setuju", fn: mountSetuju },
  { k: "absen", fn: mountAbsen },
  { k: "klaim", fn: mountKlaim },
  { k: "pelatihan", fn: mountPelatihan },
];

export function mountMockSlots(view) {
  view.querySelectorAll(".mock-slot").forEach((slot) => MOCKS.find((m) => m.k === slot.dataset.mock)?.fn(slot));
}
