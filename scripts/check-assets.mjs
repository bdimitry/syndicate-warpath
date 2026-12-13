import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join,extname} from 'node:path';
import {createHash} from 'node:crypto';

const png = Buffer.from('89504e470d0a1a0a','hex');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const unique = new Set();
let images = 0, bytes = 0;
for (const root of ['src','public','dist']) {
  for (const file of readdirSync(root,{recursive:true,withFileTypes:true})) {
    if (!file.isFile()) continue;
    const path = join(file.parentPath,file.name);
    const ext = extname(path).toLowerCase();
    assert(!['.svg','.svgz'].includes(ext),path);
    const buf = readFileSync(path);
    if (/^\.(png|webp|jpe?g)$/.test(ext)) {
      const type = buf.subarray(0,8).equals(png) ? '.png'
        : buf[0]===255 && buf[1]===216 && buf[2]===255 ? '.jpg'
        : buf.toString('ascii',0,4)==='RIFF' && buf.toString('ascii',8,12)==='WEBP' ? '.webp' : '';
      assert.equal(type,ext==='.jpeg'?'.jpg':ext,path);
      if (root==='public') {
        const built = join('dist',path.slice(root.length+1));
        assert(existsSync(built) && buf.equals(readFileSync(built)),'Missing or changed '+path);
        images++; bytes+=buf.length; unique.add(hash(buf));
      }
    } else if (/^\.(jsx?|html|css|json)$/.test(ext)) {
      // React's renderer also knows other namespaces. Inspect references and markup.
      const source=buf.toString('utf8');
      assert(!/(<svg[\s>]|data:image\/svg|\.svg(?:[?#"'\s)]|$)|\blucide(?:-react)?\b)/i.test(source),path);
    }
  }
}
assert(images>0);
console.log('Verified '+images+' raster images, '+unique.size+' unique files, '+bytes+' bytes. Production copies match public/.');
