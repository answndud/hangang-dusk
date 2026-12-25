/** 이미 구운 빛(light.bin)에서 미리보기만 다시 만든다. 빛을 구우면 저절로 함께 만들어진다. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { DIR, type Head, writePreview } from './files';

const head = JSON.parse(readFileSync(`${DIR}/light.json`, 'utf8')) as Head;
writePreview(gunzipSync(readFileSync(`${DIR}/light.bin`)), head.parts);
