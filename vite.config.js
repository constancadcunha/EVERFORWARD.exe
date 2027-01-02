import { readdirSync } from 'node:fs';

// Lists the built files and the room paintings, so the service worker can keep every room for offline use.
// The HEIC decoder is three megabytes and rarely needed, so it loads only when a photo asks for it.
export default {
  build:{chunkSizeWarningLimit:700,assetsInlineLimit:0},
  plugins:[{
    name:'rooms-list',
    generateBundle(_options,bundle) {
      this.emitFile({type:'asset',fileName:'rooms.json',source:JSON.stringify(Object.keys(bundle).filter(name=>name.startsWith('assets/')&&!/heic/.test(name)).map(name=>'/'+name).concat(readdirSync('public/rooms',{recursive:true}).filter(name=>/\.(png|jpg)$/.test(name)&&!name.startsWith('walls')).map(name=>'/rooms/'+name.replaceAll('\\','/'))))});
    },
  }],
};
