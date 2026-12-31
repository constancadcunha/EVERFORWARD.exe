import { createContext,useContext } from 'react';
// Everything a workspace section needs: records, the profile, today's date, and the actions that change them.
export const Desk=createContext(null);
export const useDesk=()=>useContext(Desk);
