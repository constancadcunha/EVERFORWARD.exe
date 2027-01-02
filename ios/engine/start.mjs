import {fire} from './node/globals.mjs';
import {current} from './node/express.mjs';
import {wake} from '../../server.mjs';

// The app calls these: a timer has run out, the app was opened again, or a page has asked for something.
export {fire,wake};
export const handle=(id,method,address,headers,body)=>{current.handle(id,method,address,JSON.parse(headers),body).catch(error=>{console.error(error);});};
