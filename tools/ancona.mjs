import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

// Frozen campaign checkpoints from 6802ec4d, before the AI set aside
// passage money. Preserve both historical replays across AI revisions.
export function checkpoint(port){
 return JSON.parse(gunzipSync(readFileSync(new URL('../test/fixtures/'+port+'-6802ec4d.json.gz',import.meta.url))));
}
export function ancona(){return checkpoint('ancona')}
