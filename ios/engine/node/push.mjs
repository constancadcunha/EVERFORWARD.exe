// Web notifications need a server that is always awake, so they stay with the computer.
import { z } from 'zod';
export const pushEndpoint=z.string().refine(()=>false,'Notifications are sent from your computer.');
export const pushService=()=>({publicKey:'',tick:async()=>{},send:async()=>{}});
