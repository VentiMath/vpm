import {findPackageJson,loadPackageJson} from '../index.cjs';
import {URL} from 'node:url';
const file:string=findPackageJson(new URL('file:///project/dist/index.js'));
const metadata=loadPackageJson<{name:string;version:string}>('/project/dist/index.js');
const name:string=metadata.name;
// @ts-expect-error requires a filename or file URL
findPackageJson(4);
// @ts-expect-error fallback must be a string
findPackageJson('src/index.js', 4);
void [file,name];
