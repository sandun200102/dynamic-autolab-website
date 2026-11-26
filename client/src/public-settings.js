import { createContext } from 'react';

export const PublicSettings = createContext(null);

export const legacyContact = {
  phone: import.meta.env.VITE_STATION_PHONE,
  email: import.meta.env.VITE_STATION_EMAIL,
  address: import.meta.env.VITE_STATION_ADDRESS,
  hours: import.meta.env.VITE_STATION_HOURS,
};
